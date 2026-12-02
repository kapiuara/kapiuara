import { useCallback, useRef, useState } from "react";
import { Building2 } from "lucide-react";
import {
  KapiAccountMenu,
  KapiButton,
  KapiNotificationBell,
  kapiToast,
  type KapiNotification
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const ORGANIZATIONS = [
  { id: "fi", name: "Facultad de Ingeniería" },
  { id: "fce", name: "Facultad de Ciencias Económicas" },
  { id: "rec", name: "Rectorado" }
];

const USER = { name: "Nicolás A.", email: "nicolas@example.com", role: "Administrador", initials: "NA" };

// Hora de referencia fija (`now`): las fechas relativas no cambian entre recargas ni en las capturas.
const NOW = new Date("2026-10-21T12:00:00Z");
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000);

const NOTIFICATIONS: KapiNotification[] = [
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

/**
 * Disparador fuera del rail: a la derecha de una barra superior. Con `triggerRef` el menú se ancla
 * debajo del botón, alineado a su borde derecho, en vez de abrir en el lugar fijo del rail.
 */
const TopBarCard = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="kapi-card" style={{ padding: "18px 20px", maxWidth: 720, marginTop: 16 }}>
      <p style={{ marginBottom: 12 }}>
        Desde una barra superior: con <code>triggerRef</code> el menú se ancla al botón (abajo, alineado a su
        borde y acotado a la ventana). Dentro del rail sigue en su lugar fijo.
      </p>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          borderRadius: 12,
          background: "var(--kapi-surface)"
        }}
      >
        <span className="kapi-strong">Gestión académica</span>
        <KapiButton
          ref={triggerRef}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          Cuenta
        </KapiButton>
      </div>
      <KapiAccountMenu
        open={open}
        onClose={close}
        user={USER}
        triggerRef={triggerRef}
        onProfile={() => kapiToast.info("Mi perfil")}
        onLogout={() => kapiToast.info("Cerrar sesión")}
      />
    </div>
  );
};

const NotificationBellCard = () => {
  const [items, setItems] = useState(NOTIFICATIONS);
  return (
    <div className="kapi-card" style={{ padding: "18px 20px", maxWidth: 480, marginTop: 16 }}>
      <p style={{ marginBottom: 12 }}>
        KapiNotificationBell: badge con las no leídas; al elegir una se marca leída. Flechas para recorrer,
        Escape para cerrar.
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <KapiNotificationBell
          items={items}
          now={NOW}
          onItemSelect={(item) => {
            setItems((list) => list.map((i) => (i.id === item.id ? { ...i, read: true } : i)));
            kapiToast.info("Abrir notificación");
          }}
          onMarkAllRead={() => setItems((list) => list.map((i) => ({ ...i, read: true })))}
          onViewAll={() => kapiToast.info("Ver todas las notificaciones")}
        />
        <KapiButton onClick={() => setItems(NOTIFICATIONS)}>Restablecer</KapiButton>
      </div>
    </div>
  );
};

export const AccountMenuDemo = () => {
  const [open, setOpen] = useState(false);
  const [org, setOrg] = useState("fi");
  const close = useCallback(() => setOpen(false), []);
  return (
    <DemoPage
      title="Menú de cuenta"
      subtitle="KapiAccountMenu: popover del botón Cuenta del rail o de un disparador propio, con tema en vivo."
    >
      <div className="kapi-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
        <p style={{ marginBottom: 12 }}>
          Sin <code>triggerRef</code> abre abajo a la izquierda (junto al rail). Cierra con click afuera o
          Escape; se recorre con las flechas. «Cambiar organización» es un ítem propio (prop `items`) con
          submenú.
        </p>
        <KapiButton aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Cerrar menú" : "Abrir menú de cuenta"}
        </KapiButton>
      </div>
      <TopBarCard />
      <NotificationBellCard />
      <KapiAccountMenu
        open={open}
        onClose={close}
        user={USER}
        notificationsCount={3}
        onNotifications={() => kapiToast.info("Notificaciones")}
        onProfile={() => kapiToast.info("Mi perfil")}
        onConfig={() => kapiToast.info("Configuración")}
        onLogout={() => kapiToast.info("Cerrar sesión")}
        items={[
          {
            id: "org",
            label: "Cambiar organización",
            icon: <Building2 size={18} strokeWidth={1.8} color="var(--kapi-ink-3)" />,
            items: ORGANIZATIONS.map((o) => ({
              label: o.name,
              type: "radio" as const,
              checked: o.id === org,
              onClick: () => setOrg(o.id)
            }))
          }
        ]}
      />
    </DemoPage>
  );
};
