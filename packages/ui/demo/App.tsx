import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useDemoDragScrollTrigger } from "./dragScrollSetting";
import { RotateCcw } from "lucide-react";
import {
  KapiAccountMenu,
  KapiCheckbox,
  KapiContextSlot,
  KapiDialogHost,
  KapiNavPanel,
  KapiNavRail,
  KapiPanelHint,
  KapiPanelLabel,
  KapiRailAccount,
  KapiShell,
  kapiToast,
  useKapiNav,
  type KapiMenuItem,
  type KapiNavNode
} from "@kapiuara/ui";
import { CATALOG } from "./catalog";
import { MENU } from "./menu";
import { DEMO_TONE_FAMILIES } from "./toneFamilies";
import "./viewStyles";
import { ScreenPicker } from "./ScreenPicker";
import { useHashRoute } from "./useHashRoute";
import { SCREEN_GROUP } from "./views/screens/screenCtx";
import { useTramitesAvisos } from "./views/screens/tramites/avisos";

const DEMO_USER = {
  name: "Nicolás A.",
  email: "nicolas@example.com",
  role: "Administrador",
  initials: "NA"
};

type ScreensModule = typeof import("./views/screens");
let screensLoad: Promise<ScreensModule> | null = null;

/**
 * Las pantallas de ejemplo (Trámites, Compendio, Persona…) son el código más pesado de la demo: se bajan
 * recién al entrar al grupo «Pantallas», en un chunk aparte. La promesa se comparte entre montajes.
 */
const useScreens = (enabled: boolean): ScreensModule | null => {
  const [mod, setMod] = useState<ScreensModule | null>(null);
  useEffect(() => {
    if (!enabled || mod) return undefined;
    let alive = true;
    screensLoad ??= import("./views/screens");
    void screensLoad.then((m) => {
      if (alive) setMod(m);
    });
    return () => {
      alive = false;
    };
  }, [enabled, mod]);
  return mod;
};

const LOADING = (
  <div className="kapi-card demo-placeholder" data-demo-loading="" role="status">
    Cargando…
  </div>
);

/** Playground: usa el propio Shell de la librería, con rail y panel (o sin rail). */
export const App = () => {
  const route = useHashRoute();
  const avisos = useTramitesAvisos();
  const dragScrollTrigger = useDemoDragScrollTrigger();
  const [withPanelRight, setWithPanelRight] = useState(false);
  const [inset, setInset] = useState(false);
  const [withRail, setWithRail] = useState(
    () => new URLSearchParams(window.location.search).get("rail") !== "0"
  ); // ?rail=0 arranca sin rail
  // ?dir=rtl arranca en RTL desde el primer render, como una app que pasa `dir` (lo usa la regresión visual).
  const [startDir] = useState(() =>
    new URLSearchParams(window.location.search).get("dir") === "rtl" ? ("rtl" as const) : undefined
  );

  const [accountOpen, setAccountOpen] = useState(false);
  const closeAccount = useCallback(() => setAccountOpen(false), []);

  const group = CATALOG.find((g) => g.id === route.group) ?? CATALOG[0]!;
  const section = group.sections.find((s) => s.id === route.section) ?? group.sections[0];

  const menuItems = useMemo<KapiMenuItem[]>(
    () => [
      {
        label: "Recargar",
        icon: <RotateCcw size={15} strokeWidth={2} />,
        onClick: () => window.location.reload()
      }
    ],
    []
  );

  // Un solo árbol: áreas en el rail, grupos y páginas en el panel (`menu.tsx`). El id de una página es su
  // ruta (`grupo/sección`). El aviso de Pantallas sale de los avisos de Trámites: ninguna vista muta la
  // navegación; cambian el store y el árbol se recalcula.
  const tree = useMemo<KapiNavNode[]>(
    () =>
      MENU.map((area) =>
        area.id === SCREEN_GROUP
          ? {
              ...area,
              badge: avisos.demorados,
              badgeTone: "danger",
              badgeLabel: `${avisos.demorados} trámites demorados`
            }
          : area
      ),
    [avisos.demorados]
  );
  const activeScreen = route.section || "personas";
  const inScreens = group.id === SCREEN_GROUP;
  const nav = useKapiNav({
    tree,
    currentId: inScreens ? `${SCREEN_GROUP}/${activeScreen}` : `${group.id}/${section?.id ?? ""}`,
    onNavigate: (id) => {
      const [g = "", s = ""] = id.split("/");
      route.go(g, s);
    }
  });

  const rail = withRail ? (
    <KapiNavRail
      aria-label="Navegación del catálogo"
      brand="K"
      {...nav.rail}
      footer={
        <>
          <KapiRailAccount user={DEMO_USER} open={accountOpen} onClick={() => setAccountOpen((o) => !o)} />
          <KapiAccountMenu
            open={accountOpen}
            onClose={closeAccount}
            user={DEMO_USER}
            notificationsCount={3}
            onNotifications={() => kapiToast.info("Notificaciones")}
            onProfile={() => kapiToast.info("Mi perfil")}
            onConfig={() => kapiToast.info("Configuración")}
            onLogout={() => kapiToast.info("Cerrar sesión")}
          />
        </>
      }
    />
  ) : undefined;

  const railToggle = (
    <KapiCheckbox
      checked={withRail}
      onChange={(e) => setWithRail(e.target.checked)}
      label="Barra de áreas a la izquierda"
    />
  );

  const panelRightToggle = (
    <KapiCheckbox
      checked={withPanelRight}
      onChange={(e) => setWithPanelRight(e.target.checked)}
      label="Panel derecho"
    />
  );

  const insetToggle = (
    <KapiCheckbox checked={inset} onChange={(e) => setInset(e.target.checked)} label="Marco envolvente" />
  );

  const demoChrome = railToggle;
  // Los interruptores del marco están donde se usan: Configuración y la página del marco.
  const showFrameToggles = group.id === "config" || nav.state.leafId === "estructura/shell";

  // Las pantallas de ejemplo traen su propio panel de contexto, contenido y overlays.
  const screens = useScreens(inScreens);
  const screen = !inScreens
    ? null
    : screens
      ? screens.renderScreen(activeScreen, route.param, { go: route.go, demoChrome })
      : { panel: null, content: LOADING, overlays: null };

  // Screens swap the catalog panel for their own, so the way to the other screens is drawn here, once,
  // above their panel: no screen can forget it, and none can draw it twice.
  const panel = screen ? (
    <div className="demo-panel">
      <div className="demo-panel__picker">
        <ScreenPicker active={activeScreen} onSelect={(id) => route.go(SCREEN_GROUP, id)} />
      </div>
      {screen.panel}
    </div>
  ) : (
    <KapiNavPanel {...nav.panel} aria-label="Menú del catálogo" searchable resizable>
      {showFrameToggles && (
        <>
          <KapiPanelLabel>Marco del catálogo</KapiPanelLabel>
          {railToggle}
          {panelRightToggle}
          {insetToggle}
        </>
      )}
    </KapiNavPanel>
  );

  return (
    <KapiShell
      toneFamilies={DEMO_TONE_FAMILIES}
      {...(dragScrollTrigger ? { dragScrollTrigger } : {})}
      {...(startDir ? { dir: startDir } : {})}
      rail={rail}
      surface={inset ? "inset" : "flat"}
      panel={panel}
      panelRight={
        withPanelRight ? (
          <KapiContextSlot side="right" aria-label="Panel derecho de ejemplo" title="Detalle" resizable>
            <KapiPanelHint>Un segundo panel contextual, del lado opuesto al de navegación.</KapiPanelHint>
          </KapiContextSlot>
        ) : undefined
      }
      contextMenuItems={menuItems}
      overlays={
        <>
          {screen?.overlays}
          {/* Único host de los diálogos imperativos (kapiConfirm, kapiAlertDialog, kapiLoading). */}
          <KapiDialogHost />
        </>
      }
    >
      {/* Sin rail, la navegación entre grupos pasa a una barra superior. */}
      {!withRail && (
        <div className="kapi-cluster">
          <div className="kapi-topnav" role="tablist" aria-label="Áreas">
            {tree.map((area) => (
              <button
                key={area.id}
                type="button"
                role="tab"
                aria-selected={area.id === nav.state.railId}
                className={`kapi-topnav__btn${area.id === nav.state.railId ? " kapi-topnav__btn--on" : ""}`}
                onClick={() => nav.rail.onSelect?.(area.id)}
              >
                {area.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {screen ? (
        screen.content
      ) : section?.render ? (
        // Las vistas del catálogo se cargan al entrar (ver `view` en catalog.tsx).
        <Suspense fallback={LOADING}>{section.render()}</Suspense>
      ) : (
        <div className="kapi-card demo-placeholder">
          TODO(port): este grupo todavía no tiene componentes portados.
        </div>
      )}
    </KapiShell>
  );
};
