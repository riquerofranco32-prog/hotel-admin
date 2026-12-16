"use client";
import { Fragment, useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import {
  AlertTriangle,
  BedDouble,
  Building2,
  Check,
  Clock,
  Database,
  FileText,
  History,
  KeyRound,
  Mail,
  Minus,
  Palette,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users as UsersIcon,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { TaskIcon } from "@/components/TaskIcon";
import { CountUp, Ring } from "@/components/viz";
import {
  Avatar,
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
  Tabs,
  toast,
} from "@/components/ui";
import { fmtDateTime, fmtTimeAgo, nowISO, today } from "@/lib/dates";
import { fb } from "@/lib/firebase";
import {
  ALL_ROLES,
  activeSeason,
  cls,
  DEFAULT_PERMISSIONS,
  DEFAULT_ROOM_TYPE_COLORS,
  money,
  normalizeRoomCategory,
  PERM_CEILING,
  PERM_INFO,
  permsFor,
  ROLE_COLOR,
  ROLE_LABEL,
  ROOM_COLOR_OPTIONS,
  ROOM_STATE_CLASS,
  ROOM_STATE_LABEL,
  ROOM_TYPES,
  roomColor,
  roomState,
  roomTariffForDate,
  seasonLabel,
  TARIFF_CATEGORIES,
  tariffsOf,
  TASK_STATUS_LABEL,
  TASK_TYPE_LABEL,
  uid,
} from "@/lib/logic";
import { DEFAULT_SETTINGS } from "@/lib/seed";
import type { Perm, Role, Room, RoomType, Season, SeasonMode, Settings, Staff, TariffCategory, TariffConfig } from "@/lib/types";

const TOUCH = "min-h-[44px] sm:min-h-0";
const STYLES = `
@media (prefers-reduced-motion: no-preference){
  @keyframes ad-tick{0%{transform:scale(0) rotate(-20deg)}60%{transform:scale(1.25) rotate(4deg)}100%{transform:scale(1) rotate(0)}}
  .ad-tick{animation:ad-tick .3s cubic-bezier(.34,1.56,.64,1) both}
}`;
const TH = "whitespace-nowrap px-4 py-2.5";

function TabLabel({
  icon: Icon,
  children,
}: {
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Icon size={16} aria-hidden /> {children}
    </span>
  );
}

function EmptyState({
  icon: Icon,
  children,
}: {
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <Empty icon={Icon}>
      <p className="max-w-md">{children}</p>
    </Empty>
  );
}

export default function AdminPage() {
  const { data } = useApp();
  const [tab, setTab] = useState<
    "usuarios" | "mucamas" | "permisos" | "habitaciones" | "config" | "auditoria" | "datos"
  >("usuarios");
  const activeStaff = data.staff.filter((s) => s.active).length;
  const onlineStaff = data.staff.filter(
    (s) => s.active && !!s.lastSeen && Date.now() - new Date(s.lastSeen).getTime() < 4 * 60_000,
  ).length;
  const onlinePct = activeStaff ? (onlineStaff / activeStaff) * 100 : 0;
  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-4 lg:p-6">
      <style>{STYLES}</style>
      <div className="aurora">
        <PageHeader
          title={<span className="serif-accent">Administradores</span>}
          subtitle="Acá manejás a las personas que trabajan en el hotel, qué puede ver cada una, las habitaciones y los datos del hotel."
        />
        <div className="stagger grid grid-cols-1 gap-4 min-[560px]:grid-cols-3">
          <div className="hero-card flex items-center justify-between gap-3 rounded-2xl p-5">
            <div>
              <div className="flex items-center gap-2 text-[15px] font-medium opacity-90">
                <UsersIcon size={18} aria-hidden /> Personas activas
              </div>
              <div className="num mt-2 text-[48px] tabular-nums leading-none">
                <CountUp value={activeStaff} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-panel p-5 shadow-card">
            <Ring value={onlinePct} size={72} stroke={8} tone="green" label={`${onlineStaff} conectadas ahora`}>
              <span className="num text-[20px] tabular-nums text-fg">{onlineStaff}</span>
            </Ring>
            <div className="min-w-0">
              <div className="label-mono flex items-center gap-2 text-[12.5px] text-gray-600">
                <span className={cls("h-2 w-2 shrink-0 rounded-full bg-green-500", onlineStaff > 0 && "pulse-dot")} aria-hidden /> Conectadas ahora
              </div>
              <div className="mt-1 text-[14px] tabular-nums text-gray-600">de {activeStaff} personas activas</div>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-gray-200/80 bg-panel p-5 shadow-card">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-inset ring-accent/20">
              <BedDouble size={22} aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="label-mono text-[12.5px] text-gray-600">Habitaciones</div>
              <div className="num mt-1.5 text-[30px] tabular-nums leading-none text-fg">
                <CountUp value={data.rooms.length} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            {
              value: "usuarios",
              label: <TabLabel icon={UsersIcon}>Personal</TabLabel>,
            },
            {
              value: "mucamas",
              label: <TabLabel icon={Sparkles}>Mucamas en curso</TabLabel>,
            },
            {
              value: "permisos",
              label: (
                <TabLabel icon={ShieldCheck}>Qué puede ver cada cargo</TabLabel>
              ),
            },
            {
              value: "habitaciones",
              label: <TabLabel icon={BedDouble}>Habitaciones</TabLabel>,
            },
            {
              value: "config",
              label: <TabLabel icon={Building2}>Datos del hotel</TabLabel>,
            },
            {
              value: "auditoria",
              label: <TabLabel icon={History}>Registro de actividad</TabLabel>,
            },
            {
              value: "datos",
              label: <TabLabel icon={Database}>Datos guardados</TabLabel>,
            },
          ]}
        />
      </div>
      {tab === "usuarios" && <Users />}
      {tab === "mucamas" && <HousekeepingMonitor />}
      {tab === "permisos" && <Permissions />}
      {tab === "habitaciones" && <Rooms />}
      {tab === "config" && <Config />}
      {tab === "auditoria" && <Audit />}
      {tab === "datos" && <DataTab />}
    </div>
  );
}

function Users() {
  const { data, idx, actions, mode, me } = useApp();
  const [edit, setEdit] = useState<Partial<Staff> | null>(null);
  const [pwdUser, setPwdUser] = useState<Staff | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [roleFilter, setRoleFilter] = useState<Role | "">("");

  async function savePassword() {
    if (!pwdUser) return;
    if (newPwd.length < 6) return toast("La contraseña debe tener al menos 6 caracteres", "error");
    if (newPwd !== confirmPwd) return toast("Las contraseñas no coinciden", "error");
    setPwdBusy(true);
    try {
      await actions.resetStaffPassword(pwdUser, { newPassword: newPwd });
      toast(`Listo ✔ Contraseña actualizada para ${pwdUser.name}`);
      setPwdUser(null);
      setNewPwd("");
      setConfirmPwd("");
    } catch (e) {
      toast("No se pudo actualizar la contraseña: " + (e as Error).message, "error");
    } finally {
      setPwdBusy(false);
    }
  }

  async function sendResetEmail() {
    if (!pwdUser) return;
    setPwdBusy(true);
    try {
      if (mode === "firebase") {
        await sendPasswordResetEmail(fb().auth, pwdUser.email);
      }
      await actions.resetStaffPassword(pwdUser, { viaEmail: true });
      toast(`Listo ✔ Se envió el restablecimiento a ${pwdUser.email}`);
      setPwdUser(null);
    } catch (e) {
      toast("No se pudo enviar el correo: " + (e as Error).message, "error");
    } finally {
      setPwdBusy(false);
    }
  }

  const activeTaskByStaff = new Map<string, (typeof data.tasks)[number]>();
  for (const t of data.tasks) {
    if (t.status === "en_progreso") {
      const who = t.startedBy || t.assignedTo;
      if (who && !activeTaskByStaff.has(who)) activeTaskByStaff.set(who, t);
    }
  }

  async function save() {
    if (!edit?.name?.trim() || !edit.email?.trim())
      return toast("Falta completar el nombre y el email", "error");
    const email = edit.email.trim().toLowerCase();
    if (!edit.id && data.staff.some((s) => s.email.toLowerCase() === email))
      return toast(
        "Ya hay una persona con ese email. Probá con otro.",
        "error",
      );
    // En Firebase el ID del documento es el email (lo usan las reglas de seguridad)
    const id = edit.id ?? (mode === "firebase" ? email : uid("st"));
    await actions.saveStaff({
      role: "recepcion",
      active: true,
      createdAt: nowISO(),
      ...edit,
      id,
      email,
      name: edit.name.trim(),
    } as Staff);
    toast("Listo ✔ Persona guardada");
    setEdit(null);
  }

  const open = new Map<string, number>();
  const done = new Map<string, number>();
  for (const t of data.tasks) {
    if (t.assignedTo && t.status !== "completada")
      open.set(t.assignedTo, (open.get(t.assignedTo) ?? 0) + 1);
    if (t.completedBy)
      done.set(t.completedBy, (done.get(t.completedBy) ?? 0) + 1);
  }
  const isOnline = (s: Staff) =>
    !!s.lastSeen && Date.now() - new Date(s.lastSeen).getTime() < 4 * 60_000;
  const list = data.staff
    .filter((s) => !roleFilter || s.role === roleFilter)
    .slice()
    .sort(
      (a, b) =>
        ALL_ROLES.indexOf(a.role) - ALL_ROLES.indexOf(b.role) ||
        a.name.localeCompare(b.name),
    );

  return (
    <div className="space-y-4">
      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {ALL_ROLES.map((r) => {
          const selected = roleFilter === r;
          return (
            <button
              key={r}
              onClick={() => setRoleFilter(selected ? "" : r)}
              aria-pressed={selected}
              className={cls(
                "lift flex min-h-[76px] items-start justify-between gap-2 rounded-xl border px-4 py-3 text-left shadow-card outline-none focus-visible:ring-[3px] focus-visible:ring-accent/30",
                selected
                  ? "border-accent bg-[linear-gradient(rgb(var(--accent)/0.08),rgb(var(--accent)/0.08))] bg-panel ring-1 ring-accent"
                  : "border-gray-200/80 bg-panel",
              )}
            >
              <span className="min-w-0">
                <span className={cls("label-mono block text-[12px] leading-snug", selected ? "text-accent" : "text-gray-600")}>
                  {ROLE_LABEL[r]}
                </span>
                <span className="num mt-1.5 block text-[30px] tabular-nums leading-none text-fg">
                  {data.staff.filter((s) => s.role === r && s.active).length}
                </span>
              </span>
              {selected && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg">
                  <Check size={13} strokeWidth={3} aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Card
        className="overflow-hidden"
        icon={UsersIcon}
        title="Personal"
        count={list.length}
        actions={
          <Button
            variant="primary"
            className={cn(TOUCH, "w-full px-4 sm:w-auto")}
            onClick={() => setEdit({ role: "mucama", active: true })}
          >
            <Plus size={16} /> Agregar persona
          </Button>
        }
      >
        <p className="border-b border-gray-200/70 px-4 py-2.5 text-[14px] text-gray-600 sm:px-5">
          Tocá un cargo de arriba para ver solo esos.
        </p>
        {list.length > 0 && (
        <div className="space-y-7 p-4 sm:p-5">
          {ALL_ROLES.map((role) => {
            const group = list.filter((x) => x.role === role);
            if (!group.length) return null;
            return (
              <section key={role} aria-label={ROLE_LABEL[role]}>
                <h3 className="mb-3 flex items-center gap-2.5">
                  <Badge dot={false} className={ROLE_COLOR[role]}>{ROLE_LABEL[role]}</Badge>
                  <span className="label-mono text-[12.5px] tabular-nums text-gray-600">{group.length}</span>
                  <span aria-hidden className="h-px flex-1 bg-gray-200/80" />
                </h3>
                <ul className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.map((s) => {
                    const online = isOnline(s);
                    return (
                      <li key={s.id} className={cls("flex flex-col rounded-xl border border-gray-200/80 bg-panel shadow-card transition-colors hover:border-gray-300", !s.active && "opacity-70 grayscale")}>
                        <div className="flex items-center gap-3 p-4">
                          <span className="relative shrink-0" title={online ? "Conectado ahora" : undefined}>
                            <span className={cls("block rounded-full p-0.5 ring-2", online ? "ring-green-500" : "ring-gray-200")}>
                              <Avatar name={s.name} size={44} />
                            </span>
                            {online && <span aria-hidden className="pulse-dot absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 shadow-[0_0_0_2px_rgb(var(--panel))]" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="break-words text-[16px] font-semibold leading-snug text-fg">
                              {s.name}{" "}
                              {s.id === me?.id && <span className="text-[13.5px] font-normal text-gray-600">(vos)</span>}
                            </div>
                            <span className={cls("mt-0.5 inline-flex items-center gap-1.5 text-[13.5px] font-medium", s.active ? "text-green-700" : "text-gray-600")}>
                              <span className={cls("h-1.5 w-1.5 rounded-full", s.active ? "bg-green-500" : "bg-gray-400")} aria-hidden />
                              {s.active ? "Activo" : "Dado de baja"}
                            </span>
                          </div>
                        </div>
                        <dl className="space-y-1.5 px-4 text-[14px] text-gray-700">
                          <div className="flex items-center gap-2"><Phone size={14} className="shrink-0 text-gray-500" aria-hidden /><dt className="sr-only">Teléfono</dt><dd className={cls("min-w-0 truncate tabular-nums", !s.phone && "text-gray-500")} title={s.phone}>{s.phone ?? "Sin teléfono"}</dd></div>
                          <div className="flex items-center gap-2">
                            <Clock size={14} className="shrink-0 text-gray-500" aria-hidden />
                            <dt className="sr-only">Última vez que entró</dt>
                            <dd className={cls("min-w-0 truncate", online && "font-medium text-green-700")}>{online ? "Conectado ahora" : s.lastSeen ? `Entró ${fmtTimeAgo(s.lastSeen)}` : "Nunca entró"}</dd>
                          </div>
                          {activeTaskByStaff.get(s.id) && (() => {
                            const act = activeTaskByStaff.get(s.id)!;
                            const rNum = idx.roomById.get(act.roomId)?.number ?? "?";
                            return (
                              <div className="mt-1 flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[13px] font-medium text-blue-800 ring-1 ring-inset ring-blue-200">
                                <span className="pulse-dot h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden />
                                <span className="truncate">Hab. {rNum} · {TASK_TYPE_LABEL[act.type]}</span>
                              </div>
                            );
                          })()}
                        </dl>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-3">
                          <div className="flex items-baseline gap-4 text-[13.5px] text-gray-600">
                            <span><b className="num mr-1 text-[18px] tabular-nums text-fg">{open.get(s.id) ?? 0}</b>sin terminar</span>
                            <span><b className="num mr-1 text-[18px] tabular-nums text-fg">{done.get(s.id) ?? 0}</b>hechas</span>
                          </div>
                          <div className="-mr-2 flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className={TOUCH}
                              title="Cambiar o restablecer contraseña"
                              onClick={() => {
                                setPwdUser(s);
                                setNewPwd("");
                                setConfirmPwd("");
                              }}
                            >
                              <KeyRound size={15} aria-hidden /> Contraseña
                            </Button>
                            <Button variant="ghost" size="sm" className={TOUCH} onClick={() => setEdit(s)}>
                              <Pencil size={15} aria-hidden /> Editar
                            </Button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        )}
        {list.length === 0 && (
          <EmptyState icon={UsersIcon}>
            No hay personas con ese cargo. Tocá el mismo cargo de arriba otra
            vez para ver a todos.
          </EmptyState>
        )}
        {mode === "firebase" && (
          <p className="border-t border-gray-200/70 bg-panel-2/60 px-4 py-3 text-[14px] leading-relaxed text-gray-700 sm:px-5">
            Para darle acceso a alguien: agregalo acá con su email. Después
            pedile que abra la app, toque “Crear cuenta” y use ese mismo email.
          </p>
        )}
      </Card>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? "Editar datos de la persona" : "Agregar persona"}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {edit?.id && edit.id !== me?.id && (
              <Button
                variant="ghost"
                className={cn(TOUCH, "text-red-700 hover:bg-red-50 hover:text-red-700 sm:mr-auto")}
                onClick={() => {
                  if (
                    confirm(
                      "¿Borrar a esta persona? Ya no va a poder entrar al panel. Lo que hizo antes (sus tareas) se guarda. No se puede deshacer.",
                    )
                  ) {
                    actions.deleteStaff(edit as Staff);
                    setEdit(null);
                  }
                }}
              >
                <Trash2 size={15} aria-hidden /> Borrar persona
              </Button>
            )}
            <Button className={TOUCH} onClick={() => setEdit(null)}>
              Cerrar sin guardar
            </Button>
            <Button variant="primary" className={TOUCH} onClick={save}>
              Guardar cambios
            </Button>
          </div>
        }
      >
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre y apellido" className="sm:col-span-2">
                <Input
                  className={TOUCH}
                  value={edit.name ?? ""}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
              </Field>
              <Field label="Email (con el que entra al panel)">
                <Input
                  className={TOUCH}
                  type="email"
                  value={edit.email ?? ""}
                  disabled={!!edit.id && mode === "firebase"}
                  onChange={(e) => setEdit({ ...edit, email: e.target.value })}
                />
              </Field>
              <Field label="Teléfono de WhatsApp (ej: 5491155551234)">
                <Input
                  className={TOUCH}
                  value={edit.phone ?? ""}
                  onChange={(e) => setEdit({ ...edit, phone: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 border-t border-gray-200/70 pt-4">
              <Field
                label="Cargo"
                hint={
                  edit.role
                    ? `Puede ver: ${permsFor(
                        edit.role as Role,
                        data.settings[0],
                      )
                        .filter((p) => PERM_INFO[p].group === "Secciones")
                        .map((p) => PERM_INFO[p].label)
                        .join(", ")}`
                    : undefined
                }
              >
                <Select
                  className={TOUCH}
                  value={edit.role}
                  onChange={(e) =>
                    setEdit({ ...edit, role: e.target.value as Role })
                  }
                  disabled={edit.id === me?.id}
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </Select>
              </Field>
              <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-panel-2/70 px-4 py-3 text-[15px] leading-snug text-fg transition-colors hover:border-gray-300 has-[:focus-visible]:border-accent has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/20 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[rgb(var(--accent))]"
                  checked={edit.active ?? true}
                  disabled={edit.id === me?.id}
                  onChange={(e) =>
                    setEdit({ ...edit, active: e.target.checked })
                  }
                />
                <span>
                  Puede entrar al panel (si lo destildás, queda dada de baja)
                </span>
              </label>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!pwdUser}
        onClose={() => setPwdUser(null)}
        title={pwdUser ? `Contraseña · ${pwdUser.name}` : "Contraseña"}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button className={TOUCH} onClick={() => setPwdUser(null)}>
              Cancelar
            </Button>
            {mode === "firebase" && (
              <Button disabled={pwdBusy} className={TOUCH} onClick={sendResetEmail}>
                <Mail size={15} aria-hidden /> Enviar correo de restablecimiento
              </Button>
            )}
            <Button variant="primary" disabled={pwdBusy} className={TOUCH} onClick={savePassword}>
              <KeyRound size={15} aria-hidden /> Guardar nueva contraseña
            </Button>
          </div>
        }
      >
        {pwdUser && (
          <div className="space-y-4">
            <p className="text-[14.5px] leading-relaxed text-gray-700">
              Usuario: <b>{pwdUser.name}</b> ({pwdUser.email})
              {pwdUser.passwordUpdatedAt && (
                <span className="mt-1 block text-[13px] text-gray-600">
                  Último cambio de contraseña: {fmtDateTime(pwdUser.passwordUpdatedAt)}
                </span>
              )}
            </p>
            <Field label="Nueva contraseña (mínimo 6 caracteres)">
              <Input
                type="password"
                className={TOUCH}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirmar nueva contraseña">
              <Input
                type="password"
                className={TOUCH}
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            {mode === "firebase" && (
              <p className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-[13.5px] text-blue-900">
                En modo Firebase también podés enviar un enlace seguro de restablecimiento al email del usuario con el botón «Enviar correo de restablecimiento».
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Seguimiento en tiempo real de mucamas dentro de Administración: qué tarea hace cada una y en qué habitación. */
function HousekeepingMonitor() {
  const { data, idx } = useApp();
  const t = today();
  const mucamas = data.staff
    .filter((s) => s.active && s.role === "mucama")
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
  const [selectedId, setSelectedId] = useState<string | null>(mucamas[0]?.id ?? null);

  const byMucama = mucamas
    .map((m) => {
      const active = data.tasks.filter(
        (x) => x.status === "en_progreso" && (x.startedBy === m.id || x.assignedTo === m.id),
      );
      const pending = data.tasks.filter(
        (x) => x.status === "pendiente" && x.assignedTo === m.id && x.dueDate <= t,
      );
      const doneToday = data.tasks.filter(
        (x) =>
          x.status === "completada" &&
          (x.completedBy === m.id || x.assignedTo === m.id) &&
          x.completedAt?.slice(0, 10) === t,
      );
      return { staff: m, active, pending, doneToday };
    })
    // Mostrar primero a las mucamas con tarea activa en curso
    .sort((a, b) => b.active.length - a.active.length || a.staff.name.localeCompare(b.staff.name));

  const selected = byMucama.find((x) => x.staff.id === selectedId) ?? byMucama[0] ?? null;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
      <Card icon={Sparkles} title="Mucamas activas" count={mucamas.length} className="min-w-0">
        {byMucama.length === 0 ? (
          <EmptyState icon={Sparkles}>No hay mucamas activas cargadas en el sistema.</EmptyState>
        ) : (
          <ul className="divide-y divide-gray-200/70">
            {byMucama.map(({ staff, active, pending, doneToday }) => {
              const isSel = selected?.staff.id === staff.id;
              const cur = active[0];
              const roomNum = cur ? idx.roomById.get(cur.roomId)?.number ?? "?" : null;
              return (
                <li key={staff.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(staff.id)}
                    aria-current={isSel ? "true" : undefined}
                    className={cls(
                      "flex w-full items-center gap-3 border-l-4 px-4 py-3.5 text-left transition-colors",
                      isSel ? "border-l-accent bg-accent/10" : "border-l-transparent hover:bg-accent/[0.05]",
                    )}
                  >
                    <Avatar name={staff.name} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15.5px] font-semibold text-fg">{staff.name}</div>
                      {cur ? (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[13.5px] font-semibold text-blue-700">
                          <span className="pulse-dot h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden />
                          <span className="truncate">
                            Trabajando en Hab. {roomNum} · {TASK_TYPE_LABEL[cur.type]}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-[13.5px] text-gray-600">
                          Sin tarea en curso · {pending.length} pendientes · {doneToday.length} hechas hoy
                        </div>
                      )}
                    </div>
                    <Badge
                      className={
                        cur
                          ? "bg-blue-50 text-blue-700 ring-blue-200"
                          : "bg-gray-100 text-gray-700 ring-gray-200"
                      }
                    >
                      {cur ? `Hab. ${roomNum}` : "Libre"}
                    </Badge>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {selected ? (
        <Card
          icon={Sparkles}
          title={`Actividad de ${selected.staff.name}`}
          className="min-w-0"
          actions={
            <Badge
              className={
                selected.active.length
                  ? "bg-blue-50 text-blue-700 ring-blue-200"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }
            >
              {selected.active.length
                ? `En curso (${selected.active.length})`
                : "Sin tarea en curso"}
            </Badge>
          }
        >
          <div className="space-y-5 p-4 sm:p-5">
            <section>
              <h4 className="label-mono mb-2.5 text-[12.5px] font-medium text-gray-600">
                Tarea en curso ahora
              </h4>
              {selected.active.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 px-4 py-4 text-[14.5px] text-gray-600">
                  {selected.staff.name} no inició ninguna tarea en este momento. Cuando comience una, aparecerá acá automáticamente con el número de habitación.
                </p>
              ) : (
                <ul className="space-y-3">
                  {selected.active.map((task) => {
                    const room = idx.roomById.get(task.roomId);
                    const doneSteps = task.checklist.filter((c) => c.done).length;
                    return (
                      <li
                        key={task.id}
                        className="rounded-xl border-2 border-blue-300 bg-blue-50/70 p-4 shadow-card"
                      >
                        <div className="flex flex-col items-start justify-between gap-2.5 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="num shrink-0 rounded-lg bg-blue-600 px-3 py-1 text-[18px] leading-none text-white tabular-nums sm:text-[20px]">
                              Hab. {room?.number ?? "?"}
                            </span>
                            <div className="min-w-0">
                              <div className="break-words text-[15px] font-semibold text-fg sm:text-[16px]">
                                <TaskIcon type={task.type} className="text-blue-700" />{" "}
                                {TASK_TYPE_LABEL[task.type]} — {task.title}
                              </div>
                              <div className="text-[13px] text-gray-700 sm:text-[13.5px]">
                                Iniciada {task.startedAt ? fmtTimeAgo(task.startedAt) : "recién"}
                                {task.startedAt ? ` (${fmtDateTime(task.startedAt)})` : ""}
                              </div>
                            </div>
                          </div>
                          <Badge className="shrink-0 bg-blue-600 text-white">{TASK_STATUS_LABEL[task.status]}</Badge>
                        </div>
                        {task.checklist.length > 0 && (
                          <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between text-[13px] text-gray-700">
                              <span>
                                Pasos completados: <b>{doneSteps}</b> de <b>{task.checklist.length}</b>
                              </span>
                              <span className="font-semibold tabular-nums text-blue-700">
                                {Math.round((doneSteps / task.checklist.length) * 100)}%
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-blue-200/70">
                              <div
                                className="h-full rounded-full bg-blue-600 transition-[width] duration-500"
                                style={{ width: `${(doneSteps / task.checklist.length) * 100}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <h4 className="label-mono mb-2.5 text-[12.5px] font-medium text-gray-600">
                Pendientes asignadas ({selected.pending.length})
              </h4>
              {selected.pending.length === 0 ? (
                <p className="text-[14px] text-gray-600">No tiene tareas pendientes para hoy.</p>
              ) : (
                <ul className="divide-y divide-gray-200/70 overflow-hidden rounded-xl border border-gray-200/80">
                  {selected.pending.map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14.5px]">
                      <span className="min-w-0 truncate">
                        <b className="tabular-nums">Hab. {idx.roomById.get(task.roomId)?.number ?? "?"}</b> ·{" "}
                        {TASK_TYPE_LABEL[task.type]} ({task.title})
                      </span>
                      <Badge className="bg-gray-100 text-gray-700">{TASK_STATUS_LABEL[task.status]}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h4 className="label-mono mb-2.5 text-[12.5px] font-medium text-gray-600">
                Finalizadas hoy ({selected.doneToday.length})
              </h4>
              {selected.doneToday.length === 0 ? (
                <p className="text-[14px] text-gray-600">Todavía no finalizó tareas hoy.</p>
              ) : (
                <ul className="divide-y divide-gray-200/70 overflow-hidden rounded-xl border border-gray-200/80">
                  {selected.doneToday.map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14.5px]">
                      <span className="min-w-0 truncate">
                        <b className="tabular-nums">Hab. {idx.roomById.get(task.roomId)?.number ?? "?"}</b> ·{" "}
                        {TASK_TYPE_LABEL[task.type]}
                      </span>
                      <span className="shrink-0 text-[13px] tabular-nums text-green-700">
                        {task.completedAt ? fmtTimeAgo(task.completedAt) : "Hecha"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </Card>
      ) : (
        <Card>
          <EmptyState icon={Sparkles}>Seleccioná una mucama para ver qué tarea está realizando.</EmptyState>
        </Card>
      )}
    </div>
  );
}

function Permissions() {
  const { data, actions } = useApp();
  const settings = data.settings[0] ?? DEFAULT_SETTINGS;
  const roles = ALL_ROLES.filter((r) => r !== "admin");
  const perms = Object.keys(PERM_INFO) as Perm[];
  const [hovCol, setHovCol] = useState<Role | null>(null);

  async function toggle(role: Role, p: Perm) {
    const cur = permsFor(role, settings);
    const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];
    await actions.saveSettings({
      ...settings,
      permissions: { ...(settings.permissions ?? {}), [role]: next },
    });
  }
  async function reset(role: Role) {
    if (
      !confirm(
        `¿Volver a lo de siempre para “${ROLE_LABEL[role]}”? Se pierden los cambios que hiciste para este cargo. Después podés volver a cambiarlos.`,
      )
    )
      return;
    const rest = { ...(settings.permissions ?? {}) };
    delete rest[role];
    await actions.saveSettings({ ...settings, permissions: rest });
    toast(`Listo ✔ ${ROLE_LABEL[role]} vuelve a tener lo de siempre`);
  }

  return (
    <Card icon={ShieldCheck} title="Qué puede ver y hacer cada cargo" className="overflow-hidden">
      <div className="m-4 flex items-start gap-3 rounded-xl border border-accent/25 bg-accent/[0.06] px-4 py-3.5 text-[15px] leading-relaxed text-gray-800 sm:mx-5">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <p>
          <b className="label-mono text-[12.5px] text-accent">Cómo usarlo:</b> cada columna es un cargo. Tocá una casilla para{" "}
          <b>darle</b> (tildada) o <b>sacarle</b> (sin tilde) ese permiso a
          todos los que tienen ese cargo. El cambio vale al instante. Si algo
          sale mal, tocá “Volver a lo de siempre” abajo del nombre del cargo.
        </p>
      </div>
      <div className="max-h-[70vh] overflow-auto overscroll-x-contain border-t border-gray-200/70">
        <table className="w-full border-separate border-spacing-0 text-[14.5px]">
          <thead>
            <tr className="label-mono text-[11.5px] text-gray-600">
              <th className="sticky left-0 top-0 z-30 w-[150px] min-w-[150px] border-b border-r border-gray-200 bg-[rgb(var(--panel-2))] px-4 py-3 text-left align-bottom font-medium sm:w-auto sm:min-w-[220px] sm:px-5">
                Qué puede hacer
              </th>
              <th className="sticky top-0 z-20 w-[92px] min-w-[92px] border-b border-gray-200 bg-[rgb(var(--panel-2))] px-2 py-3 text-center align-top font-medium">
                {ROLE_LABEL.admin}
              </th>
              {roles.map((r) => (
                <th
                  key={r}
                  onMouseEnter={() => setHovCol(r)}
                  onMouseLeave={() => setHovCol(null)}
                  className={cls(
                    "sticky top-0 z-20 w-[108px] min-w-[108px] border-b bg-[rgb(var(--panel-2))] px-2 py-3 text-center align-top font-medium transition-colors motion-reduce:transition-none",
                    hovCol === r ? "border-accent text-accent shadow-[inset_0_-2px_0_rgb(var(--accent))]" : "border-gray-200",
                  )}
                >
                  <div className="break-words leading-tight">{ROLE_LABEL[r]}</div>
                  {settings.permissions?.[r] && (
                    <button
                      onClick={() => reset(r)}
                      className="mx-auto mt-1.5 inline-flex min-h-[36px] items-center gap-1 rounded-md px-1.5 py-1 font-sans text-[12.5px] font-medium normal-case leading-tight tracking-normal text-accent transition-colors hover:bg-accent/10 hover:text-accent-hover"
                    >
                      <RotateCcw size={12} className="shrink-0" aria-hidden /> Volver a lo
                      de siempre
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(["Secciones", "Capacidades"] as const).map((g) => (
              <Fragment key={g}>
                <tr>
                  <td
                    colSpan={roles.length + 2}
                    className="border-b border-gray-200 bg-gray-100 p-0"
                  >
                    <div className="label-mono sticky left-0 w-fit px-4 py-2 text-[11.5px] font-medium text-gray-700 sm:px-5">
                      {g === "Secciones"
                        ? "Pantallas que puede ver"
                        : "Cosas que puede hacer"}
                    </div>
                  </td>
                </tr>
                {perms
                  .filter((p) => PERM_INFO[p].group === g)
                  .map((p) => (
                    <tr key={p} className="group">
                      <td className="sticky left-0 z-10 border-b border-r border-gray-200/70 bg-panel px-4 py-2 leading-snug text-fg transition-colors group-hover:bg-gray-50 sm:px-5">
                        {PERM_INFO[p].label}
                      </td>
                      <td className="border-b border-gray-200/70 px-2 py-2 text-center text-gray-400 group-hover:bg-gray-50">
                        {PERM_CEILING.admin.includes(p) ? (
                          <Check size={18} className="mx-auto" aria-hidden />
                        ) : (
                          <span title="Exclusivo de Gerencia">
                            <Minus size={16} className="mx-auto" aria-hidden />
                          </span>
                        )}
                      </td>
                      {roles.map((r) => {
                        const allowed = PERM_CEILING[r].includes(p);
                        const on = permsFor(r, settings).includes(p);
                        const changed =
                          on !== DEFAULT_PERMISSIONS[r].includes(p);
                        return (
                          <td
                            key={r}
                            onMouseEnter={() => setHovCol(r)}
                            onMouseLeave={() => setHovCol(null)}
                            className={cls(
                              "border-b border-gray-200/70 p-0 text-center transition-colors motion-reduce:transition-none",
                              changed
                                ? "bg-amber-50"
                                : hovCol === r
                                  ? "bg-accent/[0.06]"
                                  : "group-hover:bg-gray-50",
                            )}
                          >
                            {allowed ? (
                              <label className="flex h-11 w-full cursor-pointer items-center justify-center">
                                <input
                                  type="checkbox"
                                  checked={on}
                                  onChange={() => toggle(r, p)}
                                  aria-label={`${ROLE_LABEL[r]}: ${PERM_INFO[p].label}`}
                                  className="peer sr-only"
                                />
                                <span
                                  aria-hidden
                                  className={cls(
                                    "flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors duration-150 peer-focus-visible:ring-[3px] peer-focus-visible:ring-accent/50 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-panel motion-reduce:transition-none",
                                    on
                                      ? changed
                                        ? "border-amber-500 bg-amber-500 text-white"
                                        : "border-green-600 bg-green-600 text-white"
                                      : changed
                                        ? "border-amber-500 bg-panel"
                                        : "border-gray-400 bg-panel hover:border-gray-500",
                                  )}
                                >
                                  {on && <Check key={String(on)} size={15} strokeWidth={3.5} className="ad-tick" />}
                                </span>
                              </label>
                            ) : (
                              <span
                                className="flex h-11 items-center justify-center text-gray-400"
                                title="Este permiso no se puede dar, por seguridad"
                              >
                                <Minus size={16} aria-hidden />
                                <span className="sr-only">—</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-gray-200/70 bg-panel-2/60 px-4 py-3 text-[14px] leading-relaxed text-gray-700 sm:px-5">
        Los cambios valen al instante para todo el personal. “—” quiere decir
        que ese permiso no se puede dar por seguridad (por ejemplo, las mucamas
        nunca pueden ver pagos ni facturas). Las casillas en color ámbar son las
        que cambiaste respecto de lo de siempre.
      </p>
    </Card>
  );
}

function Rooms() {
  const { data, actions } = useApp();
  const [edit, setEdit] = useState<Partial<Room> | null>(null);
  const settings = data.settings[0] ?? DEFAULT_SETTINGS;
  const cur = settings.currency ?? "$";
  const t = today();
  const [tariffDraft, setTariffDraft] = useState<TariffConfig>(() => tariffsOf(settings));
  const currentSeason = activeSeason(t, { ...settings, tariffs: tariffDraft });

  async function saveTariffs(next: TariffConfig = tariffDraft) {
    await actions.saveSettings({
      ...settings,
      tariffs: next,
    });
    toast("Tarifas y temporada actualizadas ✔ (las reservas confirmadas mantienen su precio)");
  }

  async function setSeasonMode(mode: SeasonMode) {
    const next: TariffConfig = { ...tariffDraft, mode };
    setTariffDraft(next);
    await saveTariffs(next);
  }

  async function setManualSeason(manualSeason: Season) {
    const next: TariffConfig = { ...tariffDraft, mode: "manual", manualSeason };
    setTariffDraft(next);
    await saveTariffs(next);
  }

  function updateCatRate(cat: TariffCategory, season: Season, val: number) {
    setTariffDraft((prev) => ({
      ...prev,
      rates: {
        ...prev.rates,
        [cat]: { ...prev.rates[cat], [season]: Math.max(0, val || 0) },
      },
    }));
  }

  async function setCategoryColor(type: RoomType, color: string) {
    await actions.saveSettings({
      ...settings,
      roomTypeColors: {
        ...DEFAULT_ROOM_TYPE_COLORS,
        ...(settings.roomTypeColors ?? {}),
        [type]: color,
      },
    });
    toast(`Color de habitaciones ${type} actualizado ✔`);
  }

  async function save() {
    if (!edit?.number?.trim())
      return toast("Falta escribir el número de la habitación", "error");
    const number = edit.number.trim();
    if (data.rooms.some((r) => r.number === number && r.id !== edit.id))
      return toast("Ya hay una habitación con ese número", "error");
    const type = (edit.type ?? "Doble") as RoomType;
    const cat = normalizeRoomCategory(type);
    const defaultRate = tariffDraft.rates[cat]?.[currentSeason] ?? 65000;
    await actions.saveRoom({
      type,
      capacity: 2,
      ...edit,
      rate: Number(edit.rate) || defaultRate,
      color: edit.color || undefined,
      id: edit.id ?? `room_${number}`,
      number,
      floor: Number(edit.floor) || Math.floor(Number(number) / 100) * 100,
    } as Room);
    toast("Listo ✔ Habitación guardada");
    setEdit(null);
  }

  return (
    <div className="space-y-4">
      {/* Sección Tarifas y Temporadas */}
      <Card
        icon={Building2}
        title="Tarifas y temporadas"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              dot={false}
              className={
                currentSeason === "alta"
                  ? "bg-amber-100 text-amber-800 ring-amber-200"
                  : "bg-blue-50 text-blue-700 ring-blue-200"
              }
            >
              {tariffDraft.mode === "auto" ? "Modo Automático" : "Modo Manual"} · {seasonLabel(currentSeason)}
            </Badge>
            <Button variant="primary" size="sm" onClick={() => saveTariffs()}>
              Guardar tarifas
            </Button>
          </div>
        }
      >
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-panel-2/60 p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-0.5 text-[14px]">
              <div className="font-semibold text-fg">Selección de temporada</div>
              <div className="text-gray-600">
                Calendario automático: <b>Temporada Alta</b> del 26 de diciembre al 28 de febrero · <b>Temporada Baja</b> del 1 de marzo al 25 de diciembre.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Modo de temporada" className="inline-flex rounded-xl border border-gray-200 bg-panel p-1">
                <button
                  type="button"
                  onClick={() => setSeasonMode("auto")}
                  aria-pressed={tariffDraft.mode === "auto"}
                  className={cls(
                    "min-h-[36px] rounded-lg px-3 text-[13.5px] font-semibold transition-colors",
                    tariffDraft.mode === "auto" ? "bg-accent text-accent-fg shadow-sm" : "text-gray-700 hover:bg-gray-100",
                  )}
                >
                  Automático
                </button>
                <button
                  type="button"
                  onClick={() => setSeasonMode("manual")}
                  aria-pressed={tariffDraft.mode === "manual"}
                  className={cls(
                    "min-h-[36px] rounded-lg px-3 text-[13.5px] font-semibold transition-colors",
                    tariffDraft.mode === "manual" ? "bg-accent text-accent-fg shadow-sm" : "text-gray-700 hover:bg-gray-100",
                  )}
                >
                  Manual
                </button>
              </div>
              {tariffDraft.mode === "manual" && (
                <div role="group" aria-label="Temporada manual" className="inline-flex rounded-xl border border-amber-300 bg-amber-50 p-1">
                  <button
                    type="button"
                    onClick={() => setManualSeason("baja")}
                    aria-pressed={tariffDraft.manualSeason === "baja"}
                    className={cls(
                      "min-h-[36px] rounded-lg px-3 text-[13.5px] font-semibold transition-colors",
                      tariffDraft.manualSeason === "baja" ? "bg-blue-600 text-white shadow-sm" : "text-gray-700 hover:bg-amber-100",
                    )}
                  >
                    Temp. Baja
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualSeason("alta")}
                    aria-pressed={tariffDraft.manualSeason === "alta"}
                    className={cls(
                      "min-h-[36px] rounded-lg px-3 text-[13.5px] font-semibold transition-colors",
                      tariffDraft.manualSeason === "alta" ? "bg-amber-600 text-white shadow-sm" : "text-gray-700 hover:bg-amber-100",
                    )}
                  >
                    Temp. Alta
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200/80">
            <Table head={["Categoría", "Temporada baja (01/03 – 25/12)", "Temporada alta (26/12 – 28/02)", "Tarifa vigente hoy"]}>
              {TARIFF_CATEGORIES.map((cat) => {
                const row = tariffDraft.rates[cat];
                const vig = row[currentSeason];
                return (
                  <tr key={cat}>
                    <td className="px-4 py-2.5 font-semibold text-fg">{cat}</td>
                    <td className="px-4 py-2">
                      <Input
                        type="number"
                        min={0}
                        className="w-[150px] text-right tabular-nums"
                        value={row.baja}
                        onChange={(e) => updateCatRate(cat, "baja", Number(e.target.value))}
                        aria-label={`Tarifa temporada baja ${cat}`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Input
                        type="number"
                        min={0}
                        className="w-[150px] text-right tabular-nums"
                        value={row.alta}
                        onChange={(e) => updateCatRate(cat, "alta", Number(e.target.value))}
                        aria-label={`Tarifa temporada alta ${cat}`}
                      />
                    </td>
                    <td className="num whitespace-nowrap px-4 py-2.5 text-[17px] tabular-nums text-accent">
                      {money(vig, cur)}
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
          <p className="text-[13px] text-gray-600">
            Cada habitación toma automáticamente la tarifa de su categoría y temporada vigente. Los cambios de tarifas no modifican retroactivamente las reservas ya confirmadas.
          </p>
        </div>
      </Card>
      <Card
        icon={Palette}
        title="Colores por categoría en Inicio (sin rojo)"
      >
        <div className="grid grid-cols-1 gap-3 p-4 min-[420px]:grid-cols-2 sm:p-5 lg:grid-cols-5">
          {ROOM_TYPES.map((rt) => {
            const currentColor = settings.roomTypeColors?.[rt] || DEFAULT_ROOM_TYPE_COLORS[rt];
            const currentLabel = ROOM_COLOR_OPTIONS.find((o) => o.value === currentColor)?.label ?? "Personalizado";
            return (
              <div
                key={rt}
                className="flex flex-col gap-2.5 rounded-xl border border-gray-200/80 p-3 shadow-card transition-colors"
                style={{
                  borderLeft: `5px solid ${currentColor}`,
                  background: `linear-gradient(${currentColor}16, ${currentColor}16), rgb(var(--panel))`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-fg">{rt}</span>
                  <span className="rounded-full bg-panel/90 px-2 py-0.5 text-[11.5px] font-medium text-gray-700 ring-1 ring-black/10">
                    {currentLabel}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Color para habitaciones ${rt}`}>
                  {ROOM_COLOR_OPTIONS.map((opt) => {
                    const active = currentColor === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        title={opt.label}
                        aria-label={`${rt}: ${opt.label}`}
                        onClick={() => setCategoryColor(rt, opt.value)}
                        className={cls(
                          "flex h-7 w-7 items-center justify-center rounded-full text-white transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                          active ? "scale-105 ring-2 ring-fg ring-offset-2 ring-offset-panel" : "ring-1 ring-black/20",
                        )}
                        style={{ backgroundColor: opt.value }}
                      >
                        {active && <Check size={14} strokeWidth={3} aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    <Card
      className="overflow-hidden"
      icon={BedDouble}
      title="Habitaciones"
      count={data.rooms.length}
      actions={
        <Button
          variant="primary"
          className={cn(TOUCH, "w-full px-4 sm:w-auto")}
          onClick={() => setEdit({ type: "Doble", capacity: 2 })}
        >
          <Plus size={16} /> Agregar habitación
        </Button>
      }
    >
      <Table
        head={[
          "Habitación",
          "Piso",
          "Tipo y color",
          "Personas que entran",
          "Precio por noche",
          "Estado",
          "",
        ]}
      >
        {data.rooms
          .slice()
          .sort((a, b) =>
            a.number.localeCompare(b.number, undefined, { numeric: true }),
          )
          .map((r) => {
            const st = roomState(r, data);
            const c = roomColor(r, settings);
            return (
              <tr key={r.id} className={cls(r.outOfService && "text-gray-500")}>
                <td className="px-4 py-2.5">
                  <span
                    className="num inline-flex min-w-[48px] items-center justify-center rounded-md border border-gray-200 bg-panel-2 px-2.5 py-1 text-[16px] tabular-nums text-fg"
                    style={{ borderLeft: `4px solid ${c}` }}
                  >
                    {r.number}
                  </span>
                </td>
                <td className="px-4 py-2.5 tabular-nums">{r.floor}</td>
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm ring-1 ring-black/20" style={{ backgroundColor: c }} aria-hidden />
                    {r.type}
                  </span>
                </td>
                <td className="px-4 py-2.5 tabular-nums">{r.capacity}</td>
                <td className="whitespace-nowrap px-4 py-2.5 font-semibold tabular-nums text-fg">
                  {money(roomTariffForDate(r, t, settings), cur)}
                </td>
                <td className="px-4 py-2.5">
                  <Badge className={ROOM_STATE_CLASS[st]}>
                    {ROOM_STATE_LABEL[st]}
                  </Badge>
                </td>
                <td className="px-4 py-1.5 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={TOUCH}
                    onClick={() => setEdit(r)}
                  >
                    <Pencil size={15} aria-hidden /> Editar datos
                  </Button>
                </td>
              </tr>
            );
          })}
      </Table>
      {data.rooms.length === 0 && (
        <EmptyState icon={BedDouble}>
          Todavía no hay habitaciones cargadas. Tocá “Agregar habitación” para
          empezar.
        </EmptyState>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Habitación ${edit.number}` : "Agregar habitación"}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {edit?.id && (
              <Button
                variant="ghost"
                className={cn(TOUCH, "text-red-700 hover:bg-red-50 hover:text-red-700 sm:mr-auto")}
                onClick={() => {
                  if (
                    data.reservations.some(
                      (r) => r.roomId === edit.id && r.status !== "cancelada",
                    )
                  )
                    return toast(
                      "Esta habitación tiene reservas, así que no se puede borrar. Tildá “No se puede usar” para sacarla de servicio.",
                      "error",
                    );
                  if (
                    confirm(
                      `¿Borrar la habitación ${edit.number}? No se puede deshacer.`,
                    )
                  ) {
                    actions.deleteRoom(edit as Room);
                    setEdit(null);
                  }
                }}
              >
                <Trash2 size={15} aria-hidden /> Borrar habitación
              </Button>
            )}
            <Button className={TOUCH} onClick={() => setEdit(null)}>
              Cerrar sin guardar
            </Button>
            <Button variant="primary" className={TOUCH} onClick={save}>
              Guardar cambios
            </Button>
          </div>
        }
      >
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número de habitación">
                <Input
                  className={TOUCH}
                  value={edit.number ?? ""}
                  disabled={!!edit.id}
                  onChange={(e) => setEdit({ ...edit, number: e.target.value })}
                />
              </Field>
              <Field label="Piso">
                <Input
                  className={TOUCH}
                  type="number"
                  value={edit.floor ?? ""}
                  onChange={(e) =>
                    setEdit({ ...edit, floor: Number(e.target.value) })
                  }
                  placeholder="100"
                />
              </Field>
              <Field label="Tipo">
                <Select
                  className={TOUCH}
                  value={edit.type}
                  onChange={(e) =>
                    setEdit({ ...edit, type: e.target.value as RoomType })
                  }
                >
                  {ROOM_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Cuántas personas entran">
                <Input
                  className={TOUCH}
                  type="number"
                  value={edit.capacity ?? ""}
                  onChange={(e) =>
                    setEdit({ ...edit, capacity: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Precio por noche">
                <Input
                  className={TOUCH}
                  type="number"
                  value={edit.rate ?? ""}
                  onChange={(e) =>
                    setEdit({ ...edit, rate: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Color en Inicio (opcional)">
                <Select
                  className={TOUCH}
                  value={edit.color ?? ""}
                  onChange={(e) =>
                    setEdit({ ...edit, color: e.target.value || undefined })
                  }
                >
                  <option value="">Usar color de la categoría ({edit.type ?? "Doble"})</option>
                  {ROOM_COLOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 border-t border-gray-200/70 pt-4">
              <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-panel-2/70 px-4 py-3 text-[15px] leading-snug text-fg transition-colors hover:border-gray-300 has-[:focus-visible]:border-accent has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/20 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[rgb(var(--accent))]"
                  checked={!!edit.outOfService}
                  onChange={(e) =>
                    setEdit({ ...edit, outOfService: e.target.checked })
                  }
                />
                <span>No se puede usar (rota o en arreglo)</span>
              </label>
              <Field label="Anotaciones (opcional)">
                <Input
                  className={TOUCH}
                  value={edit.notes ?? ""}
                  onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
                />
              </Field>
            </div>
          </div>
        )}
      </Modal>
    </Card>
    </div>
  );
}

function Config() {
  const { data, actions } = useApp();
  const [s, setS] = useState<Settings>(data.settings[0] ?? DEFAULT_SETTINGS);
  return (
    <Card
      icon={Building2}
      title="Datos generales del hotel"
    >
      <div className="max-w-2xl space-y-5 p-4 sm:p-5">
        <Field label="Nombre del hotel">
          <Input
            className={TOUCH}
            value={s.hotelName}
            onChange={(e) => setS({ ...s, hotelName: e.target.value })}
          />
        </Field>
        <div className="grid gap-4 border-t border-gray-200/70 pt-5 sm:grid-cols-2">
          <Field label="Signo de la moneda (ej: $)">
            <Input
              className={TOUCH}
              value={s.currency}
              onChange={(e) => setS({ ...s, currency: e.target.value })}
            />
          </Field>
          <Field label="IVA que ya está incluido en los precios (%)">
            <Input
              className={TOUCH}
              type="number"
              value={s.taxRate}
              onChange={(e) => setS({ ...s, taxRate: Number(e.target.value) })}
            />
          </Field>
          <Field label="Número de la próxima factura" className="sm:col-span-2">
            <Input
              className={TOUCH}
              type="number"
              value={s.invoiceSeq}
              onChange={(e) =>
                setS({ ...s, invoiceSeq: Number(e.target.value) })
              }
            />
          </Field>
        </div>
        <div className="grid gap-4 border-t border-gray-200/70 pt-5 sm:grid-cols-2">
          <Field label="Hora de entrada de los huéspedes">
            <Input
              className={TOUCH}
              type="time"
              value={s.checkInTime}
              onChange={(e) => setS({ ...s, checkInTime: e.target.value })}
            />
          </Field>
          <Field label="Hora de salida de los huéspedes">
            <Input
              className={TOUCH}
              type="time"
              value={s.checkOutTime}
              onChange={(e) => setS({ ...s, checkOutTime: e.target.value })}
            />
          </Field>
        </div>
        <div className="border-t border-gray-200/70 pt-5">
          <Button
            variant="primary"
            className={cn(TOUCH, "w-full px-6 sm:w-auto")}
            onClick={() =>
              actions
                .saveSettings(s)
                .then(() => toast("Listo ✔ Cambios guardados"))
            }
          >
            Guardar cambios
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Audit() {
  const { data, staffName } = useApp();
  const [who, setWho] = useState("");
  const [q, setQ] = useState("");
  const list = data.activity
    .filter((a) => !who || a.by === who)
    .filter(
      (a) =>
        !q ||
        `${a.action} ${a.detail ?? ""}`.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 300);
  return (
    <Card
      className="overflow-hidden"
      icon={History}
      title="Registro de lo que hizo cada persona"
      actions={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Input
            placeholder="Escribí para buscar"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={cn(TOUCH, "w-full sm:w-[220px]")}
          />
          <Select
            value={who}
            onChange={(e) => setWho(e.target.value)}
            className={cn(TOUCH, "w-full sm:w-[220px]")}
          >
            <option value="">Todas las personas</option>
            <option value="sistema">El sistema (solo)</option>
            {data.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      }
    >
      <Table stickyHead head={["Fecha", "Persona", "Qué hizo", "Detalle"]}>
        {list.map((a) => (
          <tr key={a.id} className="align-top">
            <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-gray-600">
              {fmtDateTime(a.at)}
            </td>
            <td className="whitespace-nowrap px-4 py-2.5 font-medium text-fg">
              {staffName(a.by)}
            </td>
            <td className="min-w-[180px] px-4 py-2.5 text-fg">{a.action}</td>
            <td className="min-w-[200px] break-words px-4 py-2.5 text-gray-600">
              {a.detail}
            </td>
          </tr>
        ))}
      </Table>
      {list.length === 0 && (
        <EmptyState icon={History}>
          Todavía no hay nada anotado. Cuando alguien haga algo en el panel, lo
          vas a ver acá.
        </EmptyState>
      )}
    </Card>
  );
}

function DataTab() {
  const { data, actions, mode } = useApp();
  const [busy, setBusy] = useState(false);
  const counts: [string, number][] = [
    ["Habitaciones", data.rooms.length],
    ["Huéspedes", data.guests.length],
    ["Reservas", data.reservations.length],
    ["Tareas", data.tasks.length],
    ["Cobros cargados", data.charges.length],
    ["Pagos", data.payments.length],
    ["Facturas", data.invoices.length],
    ["Gastos", (data.expenses ?? []).length],
    ["Pedidos", data.orders.length],
    ["Mensajes", data.messages.length],
    ["Movimientos anotados", data.activity.length],
  ];
  async function run(fn: () => Promise<void>, msg: string) {
    setBusy(true);
    try {
      await fn();
      toast(msg);
    } catch (e) {
      toast("No se pudo hacer: " + (e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  const health: [string, number, React.ElementType][] = [
    ["habitaciones", data.rooms.length, BedDouble],
    ["reservas", data.reservations.length, FileText],
    ["huéspedes", data.guests.length, UserCheck],
  ];
  return (
    <div className="space-y-4">
      <div
        className="flex flex-col gap-4 rounded-xl border border-gray-200/80 bg-panel p-4 shadow-card sm:flex-row sm:items-center sm:p-5"
        role="group"
        aria-label={`Datos guardados: ${health.map(([k, v]) => `${v} ${k}`).join(", ")}`}
      >
        <div className="flex items-center gap-2.5 sm:w-[190px]">
          <span
            aria-hidden
            className={cls(
              "h-2.5 w-2.5 shrink-0 rounded-full",
              data.rooms.length ? "pulse-dot bg-green-500" : "bg-amber-500",
            )}
          />
          <span className="text-[15px] font-semibold text-fg">
            {data.rooms.length ? "Datos cargados" : "Faltan cargar datos"}
          </span>
        </div>
        <ul className="grid flex-1 grid-cols-3 divide-x divide-gray-200/70 rounded-lg border border-gray-200/70 bg-panel-2/60">
          {health.map(([k, v, HIcon]) => (
            <li key={k} className="min-w-0 px-3 py-3 sm:px-4">
              <div className="num text-[26px] leading-none tabular-nums text-fg">
                <CountUp value={v} />
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[13.5px] text-gray-600">
                <HIcon size={14} className="shrink-0 text-accent" aria-hidden />
                <span className="truncate">{k}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card icon={Database} title="Dónde se guardan los datos" className="overflow-hidden">
          <div className="space-y-4 p-4 text-[15px] sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-gray-700">
              Ahora se usa:{" "}
              <Badge
                className={cn(
                  mode === "firebase"
                    ? "bg-amber-50 text-amber-700 ring-amber-200"
                    : "bg-blue-50 text-blue-700 ring-blue-200",
                  "max-w-full whitespace-normal break-words",
                )}
              >
                {mode === "firebase"
                  ? `Datos en internet (Firebase) · ${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}`
                  : "Modo de prueba (los datos quedan solo en este navegador)"}
              </Badge>
            </div>
            {mode === "demo" && (
              <p className="leading-relaxed text-gray-700">
                Para guardar los datos reales del hotel en internet hay que cargar
                las variables{" "}
                <code className="rounded border border-gray-200 bg-gray-100 px-1 py-px font-mono text-[13px]">
                  NEXT_PUBLIC_FIREBASE_*
                </code>{" "}
                en Vercel (o en{" "}
                <code className="rounded border border-gray-200 bg-gray-100 px-1 py-px font-mono text-[13px]">.env.local</code>) y
                volver a publicar el sistema. Pedile ayuda a quien lo armó (está
                explicado en el README).
              </p>
            )}
            <ul className="grid grid-cols-1 gap-x-6 border-t border-gray-200/70 min-[420px]:grid-cols-2">
              {counts.map(([k, v]) => (
                <li
                  key={k}
                  className="flex items-baseline justify-between gap-3 border-b border-gray-200/70 py-2.5"
                >
                  <span className="min-w-0 truncate text-[14.5px] text-gray-700">
                    {k}
                  </span>
                  <b className="num text-[18px] tabular-nums leading-none text-fg">
                    <CountUp value={v} />
                  </b>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Cosas que se pueden hacer con los datos" className="overflow-hidden">
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
              <p className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-gray-700">
                Crea 39 habitaciones, huéspedes, reservas, tareas, menú y
                mensajes de ejemplo. Sirve para probar el sistema.
              </p>
              <Button
                disabled={busy}
                className={cn(TOUCH, "w-full shrink-0 sm:w-auto")}
                onClick={() =>
                  confirm(
                    "Atención: esto BORRA los datos que hay (menos las personas) y los reemplaza por datos de ejemplo. No se puede deshacer. ¿Querés seguir?",
                  ) &&
                  run(
                    () => actions.loadDemoData(true),
                    "Listo ✔ Datos de ejemplo cargados",
                  )
                }
              >
                <Database size={16} aria-hidden /> Cargar datos de ejemplo
              </Button>
            </div>
          </Card>
          <section className="overflow-hidden rounded-xl border border-red-300 bg-red-50 shadow-card">
            <h2 className="label-mono flex items-center gap-2 border-b border-red-200 px-4 py-3 text-[12.5px] font-medium text-red-700 sm:px-5">
              <AlertTriangle size={16} className="shrink-0" aria-hidden /> Zona peligrosa
            </h2>
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
              <p className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-gray-800">
                Borra habitaciones, reservas, tareas, etc. Después cargá tus
                habitaciones reales en la pestaña “Habitaciones”.
              </p>
              <Button
                variant="danger"
                disabled={busy}
                className={cn(TOUCH, "w-full shrink-0 sm:w-auto")}
                onClick={() =>
                  prompt(
                    "Esto borra TODO: habitaciones, reservas, tareas, cobros y demás (las personas se quedan). No se puede deshacer. Si estás seguro, escribí BORRAR (con mayúsculas):",
                  ) === "BORRAR" &&
                  run(
                    () => actions.wipeAll(true),
                    "Listo ✔ Se borraron los datos",
                  )
                }
              >
                <AlertTriangle size={16} aria-hidden /> Borrar todo y empezar de
                cero
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function cn(...parts: (string | false | undefined)[]): string {
  return cls(...parts);
}
