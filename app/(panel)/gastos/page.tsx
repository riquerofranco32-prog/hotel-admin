"use client";
import { useMemo, useRef, useState } from "react";
import {
  Camera,
  Eye,
  FileText,
  Image as ImageIcon,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { CountUp } from "@/components/viz";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Table,
  toast,
} from "@/components/ui";
import { addDays, fmtDate, today } from "@/lib/dates";
import {
  cls,
  DEFAULT_EXPENSE_CATEGORIES,
  EXPENSE_VOUCHER_TYPES,
  money,
  PAYMENT_METHODS,
} from "@/lib/logic";
import type { Expense, ExpenseVoucherType, PaymentMethod } from "@/lib/types";

const VOUCHER_BADGE: Record<ExpenseVoucherType, string> = {
  "Factura A": "bg-blue-50 text-blue-700 ring-blue-200",
  "Factura B": "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "Factura C": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Sin factura": "bg-amber-50 text-amber-800 ring-amber-200",
};

/** Comprime imágenes grandes a JPEG legible (máx 1200px) para guardarlas de forma segura en Firestore/localStorage. */
async function readAttachment(file: File): Promise<{ dataUrl: string; name: string }> {
  if (!file.type.startsWith("image/")) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ dataUrl: String(reader.result), name: file.name });
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
    });
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxW = 1200;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("No se pudo procesar la imagen"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.78), name: file.name });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Imagen inválida"));
    };
    img.src = url;
  });
}

export default function GastosPage() {
  const { data, actions, me, staffName } = useApp();
  const t = today();
  const settings = data.settings[0];
  const cur = settings?.currency ?? "$";
  const isManager = me?.role === "gerente" || me?.role === "admin";
  const isRecepcion = me?.role === "recepcion";
  const categories = settings?.expenseCategories?.length
    ? settings.expenseCategories
    : DEFAULT_EXPENSE_CATEGORIES;

  // Formulario de nuevo gasto
  const [date, setDate] = useState(t);
  const [category, setCategory] = useState<string>(categories[0] ?? "Servicios");
  const [description, setDescription] = useState("");
  const [supplier, setSupplier] = useState("");
  const [supplierCuit, setSupplierCuit] = useState("");
  const [amount, setAmount] = useState("");
  const [voucherType, setVoucherType] = useState<ExpenseVoucherType>("Factura B");
  const [voucherNumber, setVoucherNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Efectivo");
  const [attachment, setAttachment] = useState<{ dataUrl: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Filtros de historial
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [voucherFilter, setVoucherFilter] = useState("");
  const [from, setFrom] = useState(addDays(t, -30));
  const [to, setTo] = useState(t);
  const [preview, setPreview] = useState<Expense | null>(null);

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast("El archivo supera los 10 MB", "error");
    try {
      const att = await readAttachment(file);
      setAttachment(att);
      toast("Comprobante adjuntado ✔");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!date) return toast("Indicá la fecha del gasto", "error");
    if (!category) return toast("Elegí la categoría del gasto", "error");
    if (!description.trim()) return toast("Escribí la descripción o concepto", "error");
    if (!amt || amt <= 0) return toast("Ingresá un importe válido mayor a 0", "error");
    if (!voucherType) return toast("Elegí el tipo de comprobante", "error");
    setSaving(true);
    try {
      await actions.addExpense({
        date,
        category,
        description: description.trim(),
        supplier: supplier.trim() || undefined,
        supplierCuit: supplierCuit.trim() || undefined,
        amount: amt,
        voucherType,
        voucherNumber: voucherNumber.trim() || undefined,
        paymentMethod,
        attachmentDataUrl: attachment?.dataUrl,
        attachmentName: attachment?.name,
      });
      toast(`Listo ✔ Gasto registrado por ${money(amt, cur)}`);
      setDescription("");
      setSupplier("");
      setSupplierCuit("");
      setAmount("");
      setVoucherNumber("");
      setAttachment(null);
    } catch (err) {
      toast("No se pudo guardar el gasto: " + (err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  // RBAC: Recepción solo consulta los gastos que cargó personalmente; Gerencia/Admin consultan todos
  const visibleExpenses = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data.expenses ?? [])
      .filter((x) => (isManager ? true : x.createdBy === me?.id))
      .filter((x) => (!from || x.date >= from) && (!to || x.date <= to))
      .filter((x) => !catFilter || x.category === catFilter)
      .filter((x) => !voucherFilter || x.voucherType === voucherFilter)
      .filter(
        (x) =>
          !s ||
          x.description.toLowerCase().includes(s) ||
          (x.supplier ?? "").toLowerCase().includes(s) ||
          (x.supplierCuit ?? "").toLowerCase().includes(s) ||
          (x.voucherNumber ?? "").toLowerCase().includes(s),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [data.expenses, isManager, me?.id, from, to, catFilter, voucherFilter, q]);

  const totalFiltered = useMemo(
    () => visibleExpenses.reduce((sum, x) => sum + x.amount, 0),
    [visibleExpenses],
  );

  const byVoucher = useMemo(
    () =>
      EXPENSE_VOUCHER_TYPES.map((vt) => ({
        vt,
        count: visibleExpenses.filter((x) => x.voucherType === vt).length,
      })),
    [visibleExpenses],
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-4 lg:p-6">
      <div className="aurora">
        <PageHeader
          eyebrow="Egresos y comprobantes"
          title={<span className="serif-accent">Gastos</span>}
          subtitle={
            isRecepcion
              ? "Cargá los gastos operativos del turno, sacá foto o adjuntá la factura y consultá los registros que cargaste."
              : "Centralizá todos los egresos del hotel, sus comprobantes adjuntos, categorías y tipos de factura."
          }
        />

        {isManager && (
          <div className="stagger grid grid-cols-1 gap-4 min-[560px]:grid-cols-2 lg:grid-cols-4">
            <div className="hero-card flex flex-col justify-between gap-2 rounded-2xl p-5 lg:col-span-2">
              <div className="flex items-center gap-2 text-[15px] font-medium opacity-90">
                <ReceiptText size={18} aria-hidden /> Total de gastos del período
              </div>
              <div className="num text-[38px] leading-none tabular-nums sm:text-[48px]">
                <CountUp value={totalFiltered} format={(n) => money(n, cur)} />
              </div>
              <div className="text-[13.5px] opacity-90">
                {visibleExpenses.length} {visibleExpenses.length === 1 ? "comprobante" : "comprobantes"} entre {fmtDate(from)} y {fmtDate(to)}
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-panel p-5 shadow-card lg:col-span-2">
              <div className="label-mono text-[12px] text-gray-600">Comprobantes por tipo</div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {byVoucher.map(({ vt, count }) => (
                  <div key={vt} className="rounded-xl border border-gray-200/80 bg-panel-2/60 p-2.5 text-center">
                    <div className="num text-[24px] leading-none tabular-nums text-fg">{count}</div>
                    <div className="mt-1 text-[12px] font-medium text-gray-600">{vt}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Formulario de carga de gasto */}
      <Card icon={Plus} title="Registrar nuevo gasto">
        <form onSubmit={submitExpense} className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Fecha del gasto *">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Categoría *">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tipo de comprobante *">
              <Select value={voucherType} onChange={(e) => setVoucherType(e.target.value as ExpenseVoucherType)}>
                {EXPENSE_VOUCHER_TYPES.map((vt) => (
                  <option key={vt} value={vt}>{vt}</option>
                ))}
              </Select>
            </Field>
            <Field label="Importe total *">
              <Input
                type="number"
                min={0}
                step="any"
                placeholder="0"
                className="text-right font-semibold tabular-nums"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </Field>
            <Field label="Descripción o concepto *" className="sm:col-span-2">
              <Input
                placeholder="Ej: Compra de artículos de limpieza / Reparación caldera"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </Field>
            <Field label="Medio de pago *">
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </Field>
            <Field label="N° de factura / comprobante (opcional)">
              <Input
                placeholder="Ej: 0001-00012345"
                value={voucherNumber}
                onChange={(e) => setVoucherNumber(e.target.value)}
              />
            </Field>
            <Field label="Proveedor (opcional)" className="sm:col-span-2">
              <Input
                placeholder="Nombre o razón social del proveedor"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
              />
            </Field>
            <Field label="CUIT del proveedor (opcional)" className="sm:col-span-2">
              <Input
                placeholder="Ej: 30-71234567-4"
                value={supplierCuit}
                onChange={(e) => setSupplierCuit(e.target.value)}
              />
            </Field>
          </div>

          {/* Carga de foto / archivo adjunto */}
          <div className="rounded-xl border border-dashed border-gray-300 bg-panel-2/50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[14.5px] font-semibold text-fg">Fotografía o archivo de la factura</div>
                <div className="text-[13px] text-gray-600">
                  Podés sacar una foto directa desde el celular o adjuntar una imagen/PDF existente.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={onPickFile}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={onPickFile}
                />
                <Button type="button" onClick={() => cameraRef.current?.click()}>
                  <Camera size={16} aria-hidden /> Sacar foto
                </Button>
                <Button type="button" onClick={() => fileRef.current?.click()}>
                  <Upload size={16} aria-hidden /> Adjuntar archivo
                </Button>
              </div>
            </div>
            {attachment && (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-gray-200 bg-panel p-2.5">
                {attachment.dataUrl.startsWith("data:image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={attachment.dataUrl}
                    alt="Vista previa del comprobante"
                    className="h-14 w-14 rounded-md object-cover ring-1 ring-gray-200"
                  />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-md bg-accent/10 text-accent">
                    <FileText size={22} aria-hidden />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-fg">{attachment.name}</div>
                  <div className="text-[12.5px] text-green-700">Listo para vincular al gasto</div>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setAttachment(null)} aria-label="Quitar adjunto">
                  <X size={16} />
                </Button>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
              <Plus size={16} aria-hidden /> {saving ? "Guardando…" : "Guardar gasto"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Historial de gastos */}
      <Card
        icon={ReceiptText}
        title={isRecepcion ? "Mis gastos cargados" : "Historial de gastos"}
        count={visibleExpenses.length}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200/70 bg-panel-2/40 p-3 sm:px-5 sm:py-3.5">
          <div className="relative w-full sm:w-[240px]">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <Input
              placeholder="Buscar proveedor o descripción"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="!pl-9"
            />
          </div>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-[150px]" aria-label="Desde" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-[150px]" aria-label="Hasta" />
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-full sm:w-[160px]" aria-label="Categoría">
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select value={voucherFilter} onChange={(e) => setVoucherFilter(e.target.value)} className="w-full sm:w-[160px]" aria-label="Tipo de factura">
            <option value="">Todos los comprobantes</option>
            {EXPENSE_VOUCHER_TYPES.map((vt) => (
              <option key={vt} value={vt}>{vt}</option>
            ))}
          </Select>
        </div>

        {visibleExpenses.length > 0 ? (
          <Table
            head={[
              "Fecha",
              "Categoría",
              "Descripción / Proveedor",
              "Comprobante",
              "Medio de pago",
              <span key="m" className="block text-right">Importe</span>,
              "Cargó",
              "",
            ]}
          >
            {visibleExpenses.map((exp) => (
              <tr key={exp.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-[14px] tabular-nums text-gray-700">
                  {fmtDate(exp.date)}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5">
                  <Badge dot={false} className="bg-gray-100 text-gray-800 ring-gray-200">
                    {exp.category}
                  </Badge>
                </td>
                <td className="min-w-[200px] px-4 py-2.5">
                  <div className="font-semibold text-fg">{exp.description}</div>
                  {(exp.supplier || exp.supplierCuit) && (
                    <div className="text-[13px] text-gray-600">
                      {exp.supplier}
                      {exp.supplierCuit ? ` · CUIT ${exp.supplierCuit}` : ""}
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5">
                  <Badge dot={false} className={VOUCHER_BADGE[exp.voucherType]}>
                    {exp.voucherType}
                  </Badge>
                  {exp.voucherNumber && (
                    <div className="mt-0.5 text-[12.5px] tabular-nums text-gray-600">N° {exp.voucherNumber}</div>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 text-[14px] text-gray-700">{exp.paymentMethod}</td>
                <td className="num whitespace-nowrap px-4 py-2.5 text-right text-[17px] tabular-nums text-fg">
                  {money(exp.amount, cur)}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 text-[13.5px] text-gray-600">
                  {staffName(exp.createdBy)}
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right">
                  {exp.attachmentDataUrl && (
                    <Button variant="ghost" size="sm" onClick={() => setPreview(exp)} title="Ver comprobante adjunto">
                      <Eye size={15} aria-hidden /> Ver adjunto
                    </Button>
                  )}
                  {isManager && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-700 hover:bg-red-50 hover:text-red-700"
                      onClick={() =>
                        confirm(`¿Eliminar el gasto "${exp.description}" por ${money(exp.amount, cur)}?`) &&
                        actions.deleteExpense(exp)
                      }
                    >
                      <Trash2 size={14} aria-hidden />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty icon={ImageIcon} title="Sin gastos registrados en este filtro">
            Cargá un gasto arriba o ampliá el rango de fechas para ver el historial.
          </Empty>
        )}
      </Card>

      {/* Modal para ver foto / comprobante adjunto */}
      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        wide
        title={preview ? `Comprobante · ${preview.description}` : "Comprobante"}
        footer={<Button onClick={() => setPreview(null)}>Cerrar</Button>}
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl border border-gray-200 bg-panel-2/60 p-3.5 text-[14px]">
              <span><b>Fecha:</b> {fmtDate(preview.date)}</span>
              <span><b>Categoría:</b> {preview.category}</span>
              <span><b>Tipo:</b> {preview.voucherType}</span>
              {preview.voucherNumber && <span><b>N°:</b> {preview.voucherNumber}</span>}
              <span><b>Importe:</b> {money(preview.amount, cur)}</span>
              {preview.supplier && <span><b>Proveedor:</b> {preview.supplier}</span>}
            </div>
            {preview.attachmentDataUrl?.startsWith("data:image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.attachmentDataUrl}
                alt={preview.attachmentName ?? "Factura adjunta"}
                className="mx-auto max-h-[65vh] rounded-lg border border-gray-200 object-contain"
              />
            ) : preview.attachmentDataUrl ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 p-6 text-center">
                <FileText size={36} className="text-accent" />
                <div className="font-medium">{preview.attachmentName ?? "Documento adjunto"}</div>
                <a
                  href={preview.attachmentDataUrl}
                  download={preview.attachmentName ?? "comprobante.pdf"}
                  className="font-semibold text-accent hover:underline"
                >
                  Descargar archivo adjunto
                </a>
              </div>
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}
