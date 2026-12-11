"use client";
import { MessageCircle, Printer } from "lucide-react";
import { useApp } from "./AppProvider";
import { waLink } from "./tasks";
import { Button, Modal, toast } from "./ui";
import { fmtDate, fmtDateTime, STAY_CHECKIN_TIME, STAY_CHECKOUT_TIME } from "@/lib/dates";
import { folio, money, nights } from "@/lib/logic";
import type { Invoice, Reservation } from "@/lib/types";

export function InvoiceModal({
  invoice,
  reservation,
  onClose,
}: {
  invoice: Invoice | null;
  reservation?: Reservation | null;
  onClose: () => void;
}) {
  const { data, idx, actions, staffName } = useApp();
  const settings = data.settings[0];
  const cur = settings?.currency ?? "$";
  if (!invoice) return null;

  const invRes = reservation ?? data.reservations.find((x) => x.id === invoice.reservationId);
  const guest = invRes ? data.guests.find((g) => g.id === invRes.guestId) : undefined;
  const f = invRes ? folio(invRes, idx) : null;
  const paid = f ? Math.max(f.paid, invoice.paid ?? 0) : (invoice.paid ?? 0);
  const balance = Math.max(0, invoice.total - paid);
  const isPaid = !invoice.voided && invoice.total > 0 && balance <= 0;
  const checkInTime = settings?.checkInTime || STAY_CHECKIN_TIME;
  const checkOutTime = settings?.checkOutTime || STAY_CHECKOUT_TIME;

  function shareWhatsApp() {
    if (!invoice) return;
    const hotel = settings?.hotelName ?? "Hotel Al Mare";
    const lines = [
      `*${hotel}*`,
      `Comprobante N° ${String(invoice.number).padStart(6, "0")}`,
      `Huésped: ${invoice.guestName}`,
      `Habitación: ${invoice.roomNumber}`,
    ];
    if (invRes) {
      const n = nights(invRes);
      lines.push(
        `Entrada: ${fmtDate(invRes.checkIn)} (${checkInTime} h)`,
        `Salida: ${fmtDate(invRes.checkOut)} (${checkOutTime} h)`,
        `Estadía: ${n} ${n === 1 ? "noche" : "noches"} · ${invRes.pax} ${invRes.pax === 1 ? "persona" : "personas"}`,
      );
    }
    lines.push(
      `Total: ${money(invoice.total, cur)}`,
      `Abonado / Anticipo: ${money(paid, cur)}`,
      balance > 0 ? `Saldo pendiente: ${money(balance, cur)}` : `Saldo pendiente: ${money(0, cur)} (Pagado)`,
    );
    const text = lines.join("\n");
    const phone = guest?.phone?.replace(/\D/g, "") ?? "";
    const url = phone ? waLink(phone, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    if (guest && phone && invRes) {
      actions.logMessage({
        to: guest.id,
        toName: guest.name,
        phone: guest.phone!,
        body: text,
        reservationId: invRes.id,
      });
    }
    toast("Abriendo WhatsApp con el comprobante");
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={`Comprobante N° ${String(invoice.number).padStart(6, "0")}`}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button className="min-h-[44px] w-full sm:min-h-0 sm:w-auto" onClick={onClose}>
            Cerrar
          </Button>
          <Button variant="success" className="min-h-[44px] w-full sm:min-h-0 sm:w-auto" onClick={shareWhatsApp}>
            <MessageCircle size={15} aria-hidden /> Enviar por WhatsApp
          </Button>
          <Button variant="primary" className="min-h-[44px] w-full sm:min-h-0 sm:w-auto" onClick={() => window.print()}>
            <Printer size={15} aria-hidden /> Imprimir o guardar en PDF
          </Button>
        </div>
      }
    >
      <div className="rounded-md bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-1 ring-gray-200 sm:p-8">
        <div className="no-print flex h-0 justify-end" aria-hidden>
          <span
            className="-mr-4 -mt-4 block h-8 w-8 shrink-0 sm:-mr-8 sm:-mt-8"
            style={{
              background: "linear-gradient(225deg, rgb(var(--panel)) 50%, rgb(var(--gray-300)) 50%)",
              boxShadow: "-2px 2px 4px rgba(0,0,0,0.15)",
            }}
          />
        </div>
        {isPaid && (
          <div className="no-print pointer-events-none flex h-0 justify-end pr-2 sm:pr-10">
            <span className="num relative z-10 mt-20 -rotate-12 rounded-md border-4 border-green-600 px-3 py-1 text-[26px] uppercase leading-none tracking-wider text-green-700 opacity-80 sm:mt-24 sm:px-4 sm:text-[34px]">
              Pagado
            </span>
          </div>
        )}
        {/* En impresión todo va con colores fijos (negro y grises neutros) para que salga bien sobre blanco aunque el panel esté en tema oscuro. */}
        <div className="print-area text-[14.5px] leading-normal text-fg print:text-black sm:text-[15px]">
          <div className="flex flex-col gap-3 border-b-2 border-fg/80 pb-4 print:flex-row print:items-start print:justify-between print:border-black sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="break-words text-lg font-bold uppercase leading-tight tracking-[0.14em] sm:text-xl">
                {settings?.hotelName ?? "Hotel Al Mare"}
              </div>
              <div className="label-mono mt-1.5 text-[12px] text-gray-600 print:text-neutral-600 sm:text-[12.5px]">
                Comprobante de estadía
              </div>
            </div>
            <div className="text-left print:ml-auto print:text-right sm:ml-auto sm:text-right">
              <div className="num text-[22px] leading-tight tabular-nums sm:text-[24px]">
                N° {String(invoice.number).padStart(6, "0")}
              </div>
              <div className="text-[13.5px] tabular-nums text-gray-600 print:text-neutral-600 sm:text-[14px]">
                {fmtDateTime(invoice.issuedAt)}
              </div>
              {invoice.voided && (
                <div className="mt-1.5 inline-block rounded border-2 border-red-600 px-2 py-0.5 text-[13px] font-bold tracking-widest text-red-600">
                  ANULADA
                </div>
              )}
            </div>
          </div>

          <div className="my-5 space-y-1.5 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 print:border-neutral-300 print:bg-transparent">
            <div>
              Huésped: <b>{invoice.guestName}</b> · Habitación <b>{invoice.roomNumber}</b>
            </div>
            {invRes && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-gray-700 print:text-neutral-700">
                <span>
                  Entrada: <b>{fmtDate(invRes.checkIn)}</b> ({checkInTime} h)
                </span>
                <span>
                  Salida: <b>{fmtDate(invRes.checkOut)}</b> ({checkOutTime} h)
                </span>
                <span>
                  {nights(invRes)} {nights(invRes) === 1 ? "noche" : "noches"} · {invRes.pax}{" "}
                  {invRes.pax === 1 ? "persona" : "personas"}
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse">
              <thead>
                <tr className="label-mono border-b border-gray-300 text-left text-[12.5px] text-gray-600 print:border-neutral-400 print:text-neutral-600">
                  <th className="py-2 pr-3 font-medium">Qué es</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-medium">Cantidad</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-medium">Precio c/u</th>
                  <th className="whitespace-nowrap py-2 pl-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lines.map((l, i) => (
                  <tr key={i} className="border-b border-gray-200/70 align-top print:border-neutral-200">
                    <td className="py-2 pr-3">{l.description}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{l.qty}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{money(l.unit, cur)}</td>
                    <td className="whitespace-nowrap py-2 pl-3 text-right font-medium tabular-nums">
                      {money(l.total, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sin discriminar IVA: se muestra únicamente Total, Abonado / Anticipo y Saldo pendiente */}
          <div className="mt-5 w-full space-y-2 sm:ml-auto sm:max-w-[300px]">
            <div className="flex items-baseline justify-between gap-4 border-t-2 border-fg/80 pt-2 font-bold print:border-black">
              <span className="text-base">Total</span>
              <span className="num text-[24px] leading-none tabular-nums">{money(invoice.total, cur)}</span>
            </div>
            {(paid > 0 || balance > 0) && (
              <>
                <div className="flex justify-between gap-4 text-gray-700 print:text-neutral-700">
                  <span>Abonado / Anticipo</span>
                  <span className="font-medium tabular-nums text-green-700 print:text-black">
                    {money(paid, cur)}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-t border-gray-200 pt-1.5 font-semibold print:border-neutral-300">
                  <span>Saldo pendiente</span>
                  <span
                    className={`tabular-nums ${balance > 0 ? "text-red-700 print:text-black" : "text-green-700 print:text-black"}`}
                  >
                    {money(balance, cur)}
                  </span>
                </div>
              </>
            )}
          </div>

          <p className="mt-8 border-t border-gray-200 pt-3 text-[13px] leading-relaxed text-gray-600 print:border-neutral-300 print:text-neutral-600">
            Emitido por {staffName(invoice.issuedBy)}. Comprobante no válido como factura electrónica.
          </p>
        </div>
      </div>
    </Modal>
  );
}
