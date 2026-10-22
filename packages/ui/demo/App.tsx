import { useCallback, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  CapyAccountMenu,
  CapyContextSlot,
  CapyDialogHost,
  CapyPanelHint,
  CapyPanelItem,
  CapyPanelLabel,
  CapyPanelList,
  CapyRail,
  CapyShell,
  capyToast,
  type CapyMenuItem
} from "@capy/ui";
import { CATALOG } from "./catalog";
import { useHashRoute } from "./useHashRoute";
import { SCREEN_GROUP, renderScreen } from "./views/screens";
import { useTramitesAvisos } from "./views/screens/tramites/avisos";

const DEMO_USER = {
  name: "Nicolás A.",
  email: "nicolas@ucu.edu.ar",
  role: "Administrador",
  initials: "NA"
};

/** Playground: usa el propio Shell de la librería, con rail y panel (o sin rail). */
export const App = () => {
  const route = useHashRoute();
  const avisos = useTramitesAvisos();
  const [withRail, setWithRail] = useState(
    () => new URLSearchParams(window.location.search).get("rail") !== "0"
  ); // ?rail=0 arranca sin rail

  const [accountOpen, setAccountOpen] = useState(false);
  const closeAccount = useCallback(() => setAccountOpen(false), []);

  const group = CATALOG.find((g) => g.id === route.group) ?? CATALOG[0]!;
  const section = group.sections.find((s) => s.id === route.section) ?? group.sections[0];

  const menuItems = useMemo<CapyMenuItem[]>(
    () => [
      {
        label: "Recargar",
        icon: <RotateCcw size={15} strokeWidth={2} />,
        onClick: () => window.location.reload()
      }
    ],
    []
  );

  const goGroup = (id: string) => {
    const g = CATALOG.find((x) => x.id === id);
    route.go(id, g?.sections[0]?.id ?? "");
  };

  // Los ítems del rail se derivan del estado: Configuración fija abajo (sobre Cuenta) y el aviso de
  // Pantallas sale de los avisos de Trámites. Ninguna vista muta el rail; cambian el store y esto se recalcula.
  const railItems = CATALOG.map(({ id, label, icon }) => {
    if (id === "config") return { id, label, icon, pinned: "end" as const };
    if (id === SCREEN_GROUP)
      return {
        id,
        label,
        icon,
        badge: avisos.demorados,
        badgeTone: "danger" as const,
        badgeLabel: `${avisos.demorados} trámites demorados`
      };
    return { id, label, icon };
  });

  const rail = withRail ? (
    <CapyRail
      brand="C"
      items={railItems}
      activeId={group.id}
      onSelect={goGroup}
      footer={
        <>
          <button
            type="button"
            className="capy-rail__item capy-rail__item--account"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((o) => !o)}
          >
            <span className="capy-rail__avatar">NA</span>
            Cuenta
          </button>
          <CapyAccountMenu
            open={accountOpen}
            onClose={closeAccount}
            user={DEMO_USER}
            notificationsCount={3}
            onNotifications={() => capyToast.info("Notificaciones")}
            onProfile={() => capyToast.info("Mi perfil")}
            onConfig={() => capyToast.info("Configuración")}
            onLogout={() => capyToast.info("Cerrar sesión")}
          />
        </>
      }
    />
  ) : undefined;

  const railToggle = (
    <label className="demo-switch">
      <input type="checkbox" checked={withRail} onChange={(e) => setWithRail(e.target.checked)} />
      Rail (desmarcá para ver el shell sin rail)
    </label>
  );

  // Las pantallas de ejemplo traen su propio panel de contexto, contenido y overlays.
  const screen =
    group.id === SCREEN_GROUP
      ? renderScreen(route.section || "personas", route.param, { go: route.go, railToggle })
      : null;

  const panel = screen ? (
    screen.panel
  ) : (
    <CapyContextSlot title={group.label}>
      <CapyPanelLabel>Componentes</CapyPanelLabel>
      <CapyPanelList>
        {group.sections.map((s) => (
          <CapyPanelItem key={s.id} active={s.id === section?.id} onClick={() => route.go(group.id, s.id)}>
            {s.label}
          </CapyPanelItem>
        ))}
      </CapyPanelList>
      {railToggle}
      <CapyPanelHint>
        Cada ítem muestra esa familia en vivo. Doble click derecho abre el menú del sistema.
      </CapyPanelHint>
    </CapyContextSlot>
  );

  return (
    <CapyShell
      rail={rail}
      panel={panel}
      contextMenuItems={menuItems}
      overlays={
        <>
          {screen?.overlays}
          {/* Único host de los diálogos imperativos (capyConfirm, capyAlert, capyLoading). */}
          <CapyDialogHost />
        </>
      }
    >
      {/* Sin rail, la navegación entre grupos pasa a una barra superior. */}
      {!withRail && (
        <div className="capy-cluster">
          <div className="capy-topnav" role="tablist" aria-label="Grupos">
            {CATALOG.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={g.id === group.id}
                className={`capy-topnav__btn${g.id === group.id ? " capy-topnav__btn--on" : ""}`}
                onClick={() => goGroup(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {screen ? (
        screen.content
      ) : section?.render ? (
        section.render()
      ) : (
        <div className="capy-card demo-placeholder">
          TODO(port): este grupo todavía no tiene componentes portados.
        </div>
      )}
    </CapyShell>
  );
};
