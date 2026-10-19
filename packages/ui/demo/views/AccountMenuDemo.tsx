import { useCallback, useState } from "react";
import { CapyAccountMenu, CapyButton, capyToast } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const USER = { name: "Nicolás A.", email: "nicolas@ucu.edu.ar", role: "Administrador", initials: "NA" };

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
