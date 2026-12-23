import { useState } from "react";
import { BellOff, CalendarDays, Check, ClipboardList, ExternalLink, Package } from "lucide-react";
import {
  KapiBulkBar,
  KapiButton,
  KapiCluster,
  KapiNotificationBell,
  KapiNotificationList,
  KapiSegmented,
  kapiToast,
  type KapiNotification
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

// Hora de referencia fija (`now`): los días y las fechas relativas no cambian entre capturas.
const NOW = new Date(2026, 9, 21, 12, 0);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 9, day, hour, minute);

const AGENDA = { id: "agenda", label: "Agenda", icon: <CalendarDays size={13} />, tone: "info" } as const;
const PEDIDOS = { id: "pedidos", label: "Pedidos", icon: <Package size={13} />, tone: "warning" } as const;
const TAREAS = { id: "tareas", label: "Tareas", icon: <ClipboardList size={13} />, tone: "success" } as const;

const FIRST: KapiNotification[] = [
  {
    id: "n1",
    title: "Te asignaron la tarea «Revisar el inventario»",
    description: "Vence el viernes. Tiene tres archivos adjuntos.",
    date: at(21, 11, 48),
    source: TAREAS,
    reason: { text: "Porque eres responsable de la lista.", href: "#/estructura/notificaciones" }
  },
  {
    id: "n2",
    title: "El pedido 1042 está listo para retirar",
    date: at(21, 9, 15),
    source: PEDIDOS,
    reason: { text: "Porque hiciste el pedido.", href: "#/estructura/notificaciones" }
  },
  {
    id: "n3",
    title: "La reunión semanal pasó a las 15:00",
    description: "Sala 2, el mismo día.",
    date: at(20, 17, 30),
    read: true,
    source: AGENDA,
    reason: "Porque confirmaste que vas."
  }
];

const NEXT: KapiNotification[] = [
  {
    id: "n4",
    title: "Cambió el horario de entrega de los pedidos",
    description: "Desde noviembre se retiran de 9 a 13.",
    date: at(19, 10),
    read: true,
    source: PEDIDOS,
    reason: "Es un aviso para todas las personas."
  },
  { id: "n5", title: "Completaste la lista «Mudanza»", date: at(12, 16), read: true, source: TAREAS }
];

type Shown = "list" | "loading" | "empty" | "error";

const useInbox = () => {
  const [items, setItems] = useState(FIRST);
  const markRead = (ids: readonly string[]) =>
    setItems((prev) => prev.map((i) => (ids.includes(i.id) ? { ...i, read: true } : i)));
  const withActions = items.map((item) => ({
    ...item,
    actions: [
      ...(item.read
        ? []
        : [
            {
              id: "read",
              label: "Marcar como leída",
              icon: <Check size={14} />,
              onClick: () => markRead([item.id])
            }
          ]),
      { id: "open", label: "Abrir", icon: <ExternalLink size={14} />, href: "#/estructura/notificaciones" },
      // Un aviso obligatorio no trae esta acción.
      ...(item.id === "n4"
        ? []
        : [
            {
              id: "off",
              label: "Dejar de recibir",
              icon: <BellOff size={14} />,
              onClick: () => {
                setItems((prev) => prev.filter((i) => i.id !== item.id));
                kapiToast.info("Ya no recibirás estos avisos");
              }
            }
          ])
    ]
  }));
  return { items: withActions, setItems, markRead };
};

const Inbox = () => {
  const { items, setItems, markRead } = useInbox();
  const [selected, setSelected] = useState<string[]>([]);
  // Un aviso que ya no está no cuenta como elegido.
  const chosen = selected.filter((id) => items.some((i) => i.id === id));
  const [shown, setShown] = useState<Shown>("list");
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = !items.some((i) => i.id === "n5");
  const loadMore = () => {
    setLoadingMore(true);
    window.setTimeout(() => {
      setItems((prev) => [...prev, ...NEXT]);
      setLoadingMore(false);
    }, 700);
  };
  return (
    <DemoCard title="Bandeja">
      <p>
        La lista de la campana, en grande: por día, con origen, motivo y acciones. Al elegir alguna, la app
        dibuja <code>KapiBulkBar</code>.
      </p>
      <KapiSegmented<Shown>
        aria-label="Estado de la bandeja"
        size="sm"
        value={shown}
        onChange={setShown}
        items={[
          { id: "list", label: "Con avisos" },
          { id: "loading", label: "Cargando" },
          { id: "empty", label: "Vacía" },
          { id: "error", label: "Con error" }
        ]}
      />
      <KapiNotificationList
        items={shown === "loading" || shown === "empty" ? [] : items}
        now={NOW}
        loading={shown === "loading"}
        error={shown === "error" ? "Se perdió la conexión." : undefined}
        onRetry={() => setShown("list")}
        onItemSelect={(item) => markRead([item.id])}
        selectable
        selectedIds={chosen}
        onSelectedIdsChange={setSelected}
        onLoadMore={loadMore}
        hasMore={hasMore}
        loadingMore={loadingMore}
      />
      {(shown === "list" || shown === "error") && chosen.length > 0 && (
        <KapiBulkBar count={chosen.length} onClear={() => setSelected([])}>
          <KapiButton
            size="sm"
            onClick={() => {
              markRead(chosen);
              setSelected([]);
            }}
          >
            Marcar como leídas
          </KapiButton>
        </KapiBulkBar>
      )}
    </DemoCard>
  );
};

const Bell = () => {
  const { items, setItems, markRead } = useInbox();
  return (
    <DemoCard title="Campana">
      <p>
        El mismo ítem en el panel, con las pestañas <code>tabs</code> y un segundo enlace al pie,{" "}
        <code>onPreferences</code>.
      </p>
      <KapiCluster>
        <KapiNotificationBell
          items={items}
          now={NOW}
          tabs
          onItemSelect={(item) => markRead([item.id])}
          onMarkAllRead={() => markRead(items.map((i) => i.id))}
          onViewAll={() => kapiToast.info("Ver todas las notificaciones")}
          onPreferences={() => kapiToast.info("Preferencias de avisos")}
        />
        <KapiButton onClick={() => setItems(FIRST)}>Restablecer</KapiButton>
      </KapiCluster>
    </DemoCard>
  );
};

export const NotificationsDemo = () => (
  <DemoPage
    title="Notificaciones"
    subtitle="KapiNotificationBell y KapiNotificationList dibujan el mismo ítem: origen, motivo y acciones rápidas."
  >
    <Bell />
    <Inbox />
  </DemoPage>
);
