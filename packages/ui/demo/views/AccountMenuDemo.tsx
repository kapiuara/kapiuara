import { useCallback, useState } from "react";
import {
  CapyAccountMenu,
  CapyButton,
  CapyNotificationBell,
  capyToast,
  type CapyNotification
} from "@capy/ui";
import { DemoPage } from "./DemoPage";

const USER = { name: "Nicolás A.", email: "nicolas@ucu.edu.ar", role: "Administrador", initials: "NA" };

// Hora de referencia fija (`now`): las fechas relativas no cambian entre recargas ni en las capturas.
const NOW = new Date("2026-10-21T12:00:00Z");
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000);

const NOTIFICATIONS: CapyNotification[] = [
  {
    id: "n1",
    title: "Nueva solicitud de acceso",
    description: "Ana Pérez pidió acceso a Trámites.",
    date: minutesAgo(4)
  },
  {
    id: "n2",
    title: "Pago aprobado",
    description: "La cuota de octubre quedó acreditada.",
    date: minutesAgo(90)
  },
  { id: "n3", title: "Documento firmado", description: "Resolución 124/2026.", date: minutesAgo(60 * 26) },
  { id: "n4", title: "Mantenimiento programado", date: minutesAgo(60 * 24 * 5), read: true }
];

const NotificationBellCard = () => {
  const [items, setItems] = useState(NOTIFICATIONS);
  return (
    <div className="capy-card" style={{ padding: "18px 20px", maxWidth: 480, marginTop: 16 }}>
      <p style={{ marginBottom: 12 }}>
        CapyNotificationBell: badge con las no leídas; al elegir una se marca leída. Flechas para recorrer,
        Escape para cerrar.
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <CapyNotificationBell
          items={items}
          now={NOW}
          onItemSelect={(item) => {
            setItems((list) => list.map((i) => (i.id === item.id ? { ...i, read: true } : i)));
            capyToast.info("Abrir notificación");
          }}
          onMarkAllRead={() => setItems((list) => list.map((i) => ({ ...i, read: true })))}
          onViewAll={() => capyToast.info("Ver todas las notificaciones")}
        />
        <CapyButton onClick={() => setItems(NOTIFICATIONS)}>Restablecer</CapyButton>
      </div>
    </div>
  );
};

export const AccountMenuDemo = () => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <DemoPage
      title="Menú de cuenta"
      subtitle="CapyAccountMenu: popover del botón Cuenta del rail, con tema y fuente en vivo."
    >
      <div className="capy-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
        <p style={{ marginBottom: 12 }}>
          Se ancla abajo a la izquierda (junto al rail). Cierra con click afuera o Escape; se recorre con las
          flechas.
        </p>
        <CapyButton aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Cerrar menú" : "Abrir menú de cuenta"}
        </CapyButton>
      </div>
      <NotificationBellCard />
      <CapyAccountMenu
        open={open}
        onClose={close}
        user={USER}
        notificationsCount={3}
        onNotifications={() => capyToast.info("Notificaciones")}
        onProfile={() => capyToast.info("Mi perfil")}
        onConfig={() => capyToast.info("Configuración")}
        onLogout={() => capyToast.info("Cerrar sesión")}
      />
    </DemoPage>
  );
};
