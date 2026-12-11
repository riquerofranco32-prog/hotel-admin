// Fechas como strings "YYYY-MM-DD" (sin husos horarios para evitar corrimientos).

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISO(new Date());
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function diffDays(a: string, b: string): number {
  // b - a en días
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
export const WEEKDAYS_SHORT = ["D", "L", "M", "M", "J", "V", "S"];

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** "2026-11-05" -> "05/11" */
export function fmtShort(s: string): string {
  const [, m, d] = s.split("-");
  return `${d}/${m}`;
}

/** "2026-11-05" -> "05/11/2026" */
export function fmtDate(s?: string): string {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function fmtDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtTimeAgo(iso?: string): string {
  if (!iso) return "—";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "recién";
  if (mins < 60) return `hace ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

/** Ciclo estándar de estadía: ingreso 14:00 h hasta egreso 10:00 h del día siguiente. */
export const STAY_CHECKIN_TIME = "14:00";
export const STAY_CHECKOUT_TIME = "10:00";

function toStayDateTime(value: string, defaultTime: string): Date {
  if (value.includes("T")) return new Date(value);
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const [hh, mm] = defaultTime.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0);
}

/**
 * Calcula la cantidad de noches respetando el ciclo 14:00 h -> 10:00 h del día siguiente.
 * Ejemplo: entrada 11/12 14:00 h y salida 12/12 10:00 h = 1 noche (20 h de estadía + 4 h de recambio = 24 h).
 */
export function stayNights(
  checkIn: string,
  checkOut: string,
  checkInTime = STAY_CHECKIN_TIME,
  checkOutTime = STAY_CHECKOUT_TIME,
): number {
  if (!checkIn || !checkOut) return 1;
  const start = toStayDateTime(checkIn, checkInTime);
  const end = toStayDateTime(checkOut, checkOutTime);
  const ms = end.getTime() - start.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 1;
  const [inH, inM] = checkInTime.split(":").map(Number);
  const [outH, outM] = checkOutTime.split(":").map(Number);
  const turnoverMs = Math.max(0, ((inH * 60 + inM) - (outH * 60 + outM)) * 60000);
  return Math.max(1, Math.ceil((ms + turnoverMs) / 86400000));
}
