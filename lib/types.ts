// ===== Modelo de datos del PMS =====

export type Role = "admin" | "gerente" | "recepcion" | "encargado" | "mucama" | "mantenimiento" | "restaurante";

/** Secciones del panel + capacidades especiales. El admin puede ajustar qué tiene cada rol. */
export type Perm =
  | "dashboard"
  | "mi_jornada"
  | "mucamas"
  | "recepcion"
  | "reservas"
  | "huespedes"
  | "mantenimiento"
  | "menus"
  | "whatsapp"
  | "facturacion"
  | "gastos"
  | "finanzas"
  | "automatizaciones"
  | "administradores"
  // capacidades
  | "ver_montos"
  | "editar_reservas"
  | "gestionar_tareas"
  | "registrar_pagos";

export interface Staff {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  active: boolean;
  createdAt: string;
  lastSeen?: string;
  passwordUpdatedAt?: string;
  demoPassword?: string;
}

export type TariffCategory = "Doble" | "Triple" | "Cuádruple" | "Quíntuple" | "Departamento";
export type RoomType = TariffCategory | "Simple" | "Suite" | "Familiar";
export type Season = "alta" | "baja";
export type SeasonMode = "auto" | "manual";

export interface TariffConfig {
  mode: SeasonMode;
  manualSeason: Season;
  rates: Record<TariffCategory, { baja: number; alta: number }>;
}

export interface Room {
  id: string;
  number: string;
  floor: number; // 100, 200, 300...
  type: RoomType;
  capacity: number;
  rate: number; // tarifa por noche
  color?: string; // color personalizado opcional (sin rojo)
  notes?: string;
  outOfService?: boolean; // bloqueo manual
}

export interface Guest {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  document?: string;
  nationality?: string;
  notes?: string;
  tags?: string[]; // VIP, Frecuente, Empresa, etc.
  company?: string;
  // Información fiscal y comercial (opcional)
  cuit?: string;
  razonSocial?: string;
  domicilioFiscal?: string;
  // Información vehicular (opcional)
  patente?: string;
  vehiculoMarca?: string;
  vehiculoModelo?: string;
  birthday?: string; // YYYY-MM-DD
  preferences?: string;
  blacklisted?: boolean;
  createdAt: string;
}

export type ReservationStatus =
  | "pendiente" // sin confirmar / sin seña
  | "confirmada" // reservada
  | "checkin" // huésped en el hotel
  | "checkout" // ya salió
  | "cancelada"
  | "no_show";

export interface Reservation {
  id: string;
  roomId: string;
  guestId: string;
  guestName: string;
  checkIn: string; // YYYY-MM-DD (ingreso 14:00 h)
  checkOut: string; // YYYY-MM-DD (egreso 10:00 h)
  pax: number;
  status: ReservationStatus;
  rate: number; // tarifa por noche acordada (o promedio si cruza temporadas)
  baseTotal?: number; // importe original de alojamiento antes de descuento
  discountPct?: number; // descuento porcentual variable (0-100)
  discountAmount?: number; // importe descontado
  seasonSummary?: string; // detalle de temporada aplicada
  deposit?: number; // seña / anticipo ingresado al crear la reserva
  source: "Directo" | "Booking" | "Expedia" | "Airbnb" | "Teléfono" | "WhatsApp" | "Walk-in";
  notes?: string;
  createdAt: string;
  createdBy?: string;
  checkedInAt?: string;
  checkedInBy?: string;
  checkedOutAt?: string;
  checkedOutBy?: string;
}

// Visual del calendario
export type VisualStatus = "ocupada" | "reservada" | "proxima" | "otros";

// ===== Mantenimiento / Housekeeping =====
export type TaskType =
  | "pre_salida"
  | "cambio_sabanas"
  | "limpieza_salida"
  | "reposicion"
  | "inspeccion"
  | "preparar_llegada"
  | "repaso_diario"
  | "servicio"
  | "fondo"
  | "repaso"
  | "reparacion"
  | "otro";

export type TaskTrigger = "proxima_salida" | "checkout" | "llegada" | "estadia" | "manual";
export type TaskStatus = "pendiente" | "en_progreso" | "completada";
export type Priority = "baja" | "media" | "alta" | "urgente";

export interface ChecklistItem {
  label: string;
  done: boolean;
  doneBy?: string;
  doneAt?: string;
}

export interface TaskLog {
  at: string;
  by: string; // staff id
  action: string;
}

export interface Task {
  id: string;
  roomId: string;
  reservationId?: string;
  type: TaskType;
  title: string;
  trigger: TaskTrigger;
  priority: Priority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  assignedTo?: string; // staff id
  checklist: ChecklistItem[];
  blocksRoom?: boolean; // la habitación queda fuera de servicio hasta completar
  notes?: string;
  createdAt: string;
  createdBy: string; // staff id o "sistema"
  startedAt?: string;
  startedBy?: string;
  completedAt?: string;
  completedBy?: string;
  log: TaskLog[];
}

// Estado operativo de la habitación (calculado)
export type RoomState = "lista" | "ocupada" | "sucia" | "en_limpieza" | "mantenimiento" | "fuera_servicio";

// ===== Facturación =====
export type ChargeCategory = "alojamiento" | "restaurante" | "minibar" | "lavanderia" | "spa" | "otros";

export interface Charge {
  id: string;
  reservationId: string;
  description: string;
  category: ChargeCategory;
  amount: number;
  date: string;
  createdBy: string;
  orderId?: string;
}

export type PaymentMethod =
  | "Efectivo"
  | "Tarjeta de crédito"
  | "Tarjeta de débito"
  | "Transferencia"
  | "Cheque"
  | "Mercado Pago";

export type PaymentStatus = "pendiente" | "parcial" | "pagado" | "a_favor";

// ===== Gastos =====
export type ExpenseCategory = "Servicios" | "Compras" | "Limpieza" | "Mantenimiento" | "Insumos" | "Otros";
export type ExpenseVoucherType = "Factura A" | "Factura B" | "Factura C" | "Sin factura";

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: string;
  description: string;
  supplier?: string;
  supplierCuit?: string;
  amount: number;
  voucherType: ExpenseVoucherType;
  voucherNumber?: string;
  paymentMethod: PaymentMethod;
  attachmentDataUrl?: string;
  attachmentName?: string;
  createdAt: string;
  createdBy: string;
}

export interface Payment {
  id: string;
  reservationId: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  reference?: string;
  createdBy: string;
}

export interface InvoiceLine {
  description: string;
  qty: number;
  unit: number;
  total: number;
}

export interface Invoice {
  id: string;
  number: number;
  reservationId: string;
  guestName: string;
  roomNumber: string;
  lines: InvoiceLine[];
  baseTotal?: number; // precio original antes de descuento
  discountPct?: number;
  discountAmount?: number;
  subtotal: number;
  tax: number;
  total: number;
  paid?: number; // importe ya abonado / anticipo al emitir
  balance?: number; // saldo pendiente al emitir
  issuedAt: string;
  issuedBy: string;
  voided?: boolean;
}

// ===== Menús / room service =====
export type MenuCategory = "Desayuno" | "Entradas" | "Principales" | "Postres" | "Bebidas" | "Minibar";

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description?: string;
  available: boolean;
}

export interface OrderLine {
  menuItemId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  reservationId: string;
  roomId: string;
  lines: OrderLine[];
  total: number;
  status: "pendiente" | "preparando" | "entregado" | "cancelado";
  notes?: string;
  createdAt: string;
  createdBy: string;
  deliveredAt?: string;
  deliveredBy?: string;
}

// ===== WhatsApp =====
export interface MessageTemplate {
  id: string;
  name: string;
  body: string;
  audience: "huesped" | "staff";
}

export interface MessageLog {
  id: string;
  to: string;
  toName: string;
  phone: string;
  body: string;
  reservationId?: string;
  taskId?: string;
  sentAt: string;
  sentBy: string;
}

// ===== Auditoría =====
export interface Activity {
  id: string;
  at: string;
  by: string;
  action: string;
  entity: string; // reservations/xyz
  detail?: string;
}

export interface AutomationConfig {
  preSalida: boolean;
  preSalidaDias: number; // 0 = el mismo día, 1 = desde el día anterior
  checkoutTasks: boolean;
  checkoutTipos: TaskType[];
  llegada: boolean;
  llegadaDias: number;
  repasoDiario: boolean;
  autoAsignar: boolean;
  escalarVencidas: boolean;
  noShowAuto: boolean;
  noShowDias: number;
  cerrarAlCheckin: boolean;
  avisosEnVivo: boolean;
  reporteBloquea: boolean; // un problema reportado por una mucama bloquea la habitación
  sabanasAuto: boolean; // crear tarea de cambio de sábanas en habitaciones ocupadas
  sabanasCadaDias: number;
}

export interface Settings {
  id: "general";
  hotelName: string;
  currency: string;
  taxRate: number; // ej 21
  checkInTime: string;
  checkOutTime: string;
  /** legado (v1): se migra a `automation` */
  rules?: { preSalida: boolean; checkoutTasks: boolean; llegada: boolean; repasoDiario: boolean };
  automation?: Partial<AutomationConfig>;
  permissions?: Partial<Record<Role, Perm[]>>;
  roomTypeColors?: Partial<Record<RoomType, string>>;
  tariffs?: TariffConfig;
  expenseCategories?: string[];
  invoiceSeq: number;
}

export interface DataState {
  rooms: Room[];
  guests: Guest[];
  reservations: Reservation[];
  tasks: Task[];
  staff: Staff[];
  charges: Charge[];
  payments: Payment[];
  invoices: Invoice[];
  expenses: Expense[];
  menuItems: MenuItem[];
  orders: Order[];
  templates: MessageTemplate[];
  messages: MessageLog[];
  activity: Activity[];
  settings: Settings[];
}

export type CollectionName = keyof DataState;

export const COLLECTIONS: CollectionName[] = [
  "rooms",
  "guests",
  "reservations",
  "tasks",
  "staff",
  "charges",
  "payments",
  "invoices",
  "expenses",
  "menuItems",
  "orders",
  "templates",
  "messages",
  "activity",
  "settings",
];
