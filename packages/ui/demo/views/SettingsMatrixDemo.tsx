import { useEffect, useRef, useState } from "react";
import {
  KapiSelect,
  KapiSettingsMatrix,
  type KapiSettingsMatrixCellId,
  type KapiSettingsMatrixValue
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const CHANNELS = [
  { id: "bell", label: "Campanita" },
  { id: "mail", label: "Correo" },
  { id: "push", label: "Push" }
] as const;
type Channel = (typeof CHANNELS)[number]["id"];

const GROUPS = [
  { id: "orders", label: "Pedidos", description: "Compras y retiros" },
  { id: "tasks", label: "Tareas" }
] as const;
const NOTICES = [
  {
    id: "ready",
    label: "Pedido listo para retirar",
    description: "Cuando el depósito termina de prepararlo.",
    group: "orders"
  },
  { id: "delayed", label: "Cambio en la fecha de entrega", group: "orders" },
  {
    id: "receipt",
    label: "Comprobante de compra",
    group: "orders",
    locked: true,
    lockedReason: "Obligatorio: lo necesitas para retirar el pedido.",
    unavailable: ["push"]
  },
  {
    id: "assigned",
    label: "Te asignaron una tarea",
    description: "Con el enlace para abrirla.",
    group: "tasks"
  },
  { id: "due", label: "Una tarea está por vencer", group: "tasks" }
] as const;
type Notice = (typeof NOTICES)[number]["id"];

const NEWS_CHANNELS = [
  CHANNELS[0],
  CHANNELS[1],
  { id: "push", label: "Push", disabled: true, description: "Sin activar en este navegador" }
] as const;
const NEWS = [
  {
    id: "monthly",
    label: "Resumen mensual",
    description: "Lo que cambió en el mes, en un solo aviso.",
    hasSwitch: true
  },
  { id: "tips", label: "Consejos de uso", hasSwitch: true }
] as const;

const PRIORITIES = [
  { value: "low", label: "Baja" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "Alta" }
];

/** La app guarda cada cambio al instante: marca las celdas y las suelta cuando termina. */
const useAutosave = () => {
  const [value, setValue] = useState<KapiSettingsMatrixValue<Notice, Channel>>({
    ready: { bell: true, mail: true, push: true },
    delayed: { bell: true, mail: false },
    receipt: { bell: true, mail: true },
    assigned: { bell: true, mail: true },
    due: { bell: true }
  });
  const [saving, setSaving] = useState<KapiSettingsMatrixCellId<Notice, Channel>[]>([]);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const save = (
    next: KapiSettingsMatrixValue<Notice, Channel>,
    cells: KapiSettingsMatrixCellId<Notice, Channel>[]
  ) => {
    setValue(next);
    setSaving(cells);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaving([]), 900);
  };
  return { value, saving, save };
};

export const SettingsMatrixDemo = () => {
  const { value, saving, save } = useAutosave();
  return (
    <DemoPage
      title="Matriz de preferencias"
      subtitle="Un interruptor por fila y canal, con filas bloqueadas, casillas de columna y de grupo, interruptor general y celdas propias."
    >
      <DemoCard title="Avisos por canal">
        <KapiSettingsMatrix
          aria-label="Avisos por canal"
          rows={NOTICES}
          columns={CHANNELS}
          groups={GROUPS}
          value={value}
          saving={saving}
          onChange={(next, { cells }) => save(next, cells)}
        />
      </DemoCard>
      <DemoCard title="Novedades: los canales, sólo con la fila encendida">
        <KapiSettingsMatrix
          aria-label="Novedades"
          rows={NEWS}
          columns={NEWS_CHANNELS}
          columnToggles={false}
          defaultEnabledRows={["monthly"]}
          defaultValue={{ monthly: { mail: true }, tips: { bell: true } }}
          saving={[{ rowId: "monthly", columnId: "mail" }]}
        />
      </DemoCard>
      <DemoCard title="Celda propia: la prioridad de cada aviso">
        <KapiSettingsMatrix
          aria-label="Prioridad de cada aviso"
          rows={NOTICES.slice(0, 3).map(({ id, label }) => ({ id, label, locked: id === "receipt" }))}
          columns={CHANNELS}
          defaultValue={{
            ready: { bell: "high", mail: "normal" },
            receipt: { bell: "normal", mail: "high" }
          }}
          renderCell={({ value: priority, onChange, controlProps }) => (
            <KapiSelect
              {...controlProps}
              size="sm"
              searchable={false}
              options={PRIORITIES}
              value={priority ?? "low"}
              onChange={(next) => next !== null && onChange(next)}
            />
          )}
        />
      </DemoCard>
    </DemoPage>
  );
};
