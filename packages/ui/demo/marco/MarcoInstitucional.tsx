import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  House,
  Landmark,
  LayoutGrid,
  Moon,
  Scale,
  Sun,
  UserCog,
  Users
} from "lucide-react";
import {
  KapiAppBar,
  KapiAppFrame,
  KapiAppLauncher,
  KapiAccountButton,
  KapiBottomNav,
  KapiButton,
  KapiCard,
  KapiCardBody,
  KapiGrid,
  KapiNav,
  KapiNavPanel,
  KapiNotificationBell,
  KapiPageHeader,
  KapiRail,
  KapiRailAccount,
  KapiRoot,
  KapiShell,
  KapiSkipLink,
  useKapiNav,
  useKapiTheme,
  type KapiAppLauncherItem,
  type KapiNavNode
} from "@kapiuara/ui";
import { INSTITUCION_DEMO } from "./institucion";
import { SISTEMAS, type MarcoSistema } from "./sistemas";

/*
 * «Marco institucional» a pantalla completa: el mismo marco para cinco sistemas de una institución,
 * cada uno con su color y su forma de navegar. Se abre con `?marco=<sistema>` (y `&tema=dark`);
 * `main.tsx` lo monta en lugar del catálogo, porque el marco ES la página y la barra inferior mira
 * el ancho de la ventana.
 */

const USUARIO = { name: "Ana Pérez", email: "ana@ejemplo.edu.ar", role: "Coordinación" };

const APPS: KapiAppLauncherItem[] = SISTEMAS.map((s) => ({
  id: s.id,
  label: s.nombre,
  icon: <Landmark size={24} />,
  href: `?marco=${s.id}`
}));

/** El escudo de ejemplo: un ícono genérico. El de la institución lo pone cada app. */
const Escudo = () => (
  <span className="demo-marco__escudo" aria-hidden="true">
    <Landmark size={18} />
  </span>
);

const TemaBoton = () => {
  const { theme, setPreference } = useKapiTheme();
  const oscuro = theme === "dark";
  return (
    <KapiButton
      variant="ghost"
      tone="neutral"
      iconOnly
      icon={oscuro ? <Sun size={20} /> : <Moon size={20} />}
      aria-label={oscuro ? "Usar tema claro" : "Usar tema oscuro"}
      onClick={() => setPreference(oscuro ? "light" : "dark")}
    />
  );
};

/** `?tema=dark|light` fija el tema al abrir (para las capturas); después manda el botón. */
const TemaInicial = ({ tema }: { tema: string | null }) => {
  const { setPreference } = useKapiTheme();
  useEffect(() => {
    if (tema === "dark" || tema === "light") setPreference(tema);
  }, [tema, setPreference]);
  return null;
};

const SECCIONES_PORTAL = [
  { id: "inicio", label: "Inicio", icon: <House size={20} /> },
  { id: "apps", label: "Aplicaciones", icon: <LayoutGrid size={20} /> },
  { id: "perfil", label: "Perfil", icon: <UserCog size={20} /> }
];

type GestionId = "alumnos" | "listado" | "legajos" | "cursada" | "comisiones" | "actas" | "calendario";

const ARBOL_GESTION: KapiNavNode<GestionId>[] = [
  {
    id: "alumnos",
    label: "Alumnos",
    icon: <Users size={16} aria-hidden="true" />,
    children: [
      { id: "listado", label: "Listado" },
      { id: "legajos", label: "Legajos" }
    ]
  },
  {
    id: "cursada",
    label: "Cursada",
    icon: <GraduationCap size={16} aria-hidden="true" />,
    children: [
      { id: "comisiones", label: "Comisiones" },
      { id: "actas", label: "Actas", badge: 2, badgeTone: "danger", badgeLabel: "2 actas por cerrar" }
    ]
  },
  { id: "calendario", label: "Calendario", icon: <CalendarDays size={16} aria-hidden="true" /> }
];

type NormaId = "normas" | "resoluciones" | "ordenanzas" | "estatuto";

const ARBOL_DIGESTO: KapiNavNode<NormaId>[] = [
  {
    id: "normas",
    label: "Normas",
    children: [
      { id: "resoluciones", label: "Resoluciones", icon: <FileText size={16} aria-hidden="true" /> },
      { id: "ordenanzas", label: "Ordenanzas", icon: <Scale size={16} aria-hidden="true" /> },
      { id: "estatuto", label: "Estatuto", icon: <BookOpen size={16} aria-hidden="true" /> }
    ]
  }
];

const Tarjetas = ({ cuantas }: { cuantas: number }) => (
  <KapiGrid min={220} gap={16}>
    {Array.from({ length: cuantas }, (_, i) => (
      <KapiCard key={i}>
        <KapiCardBody>
          <strong>Elemento {i + 1}</strong>
          <p className="kapi-muted" style={{ marginBottom: 0 }}>
            Un contenido de ejemplo con el mismo marco en todos los sistemas.
          </p>
        </KapiCardBody>
      </KapiCard>
    ))}
  </KapiGrid>
);

const Pagina = ({ sistema, titulo }: { sistema: MarcoSistema; titulo: string }) => (
  <>
    <KapiPageHeader
      title={titulo}
      subtitle={sistema.resumen}
      actions={<KapiButton>Nueva acción</KapiButton>}
    />
    <div style={{ marginTop: "var(--kapi-space-8)" }}>
      <Tarjetas cuantas={6} />
    </div>
  </>
);

const Barra = ({ sistema, nav }: { sistema: MarcoSistema; nav?: ReactNode }) => (
  <KapiAppBar
    brand={<Escudo />}
    title={sistema.nombre}
    brandHref={`?marco=${sistema.id}`}
    accent={sistema.barra}
    {...(sistema.forma === "superior" ? { maxWidth: sistema.ancho } : {})}
    {...(nav ? { nav } : {})}
    actions={
      <>
        <KapiNotificationBell
          items={[{ id: "n1", title: "Tu trámite avanzó", date: "2026-12-01T10:00:00" }]}
        />
        <KapiAppLauncher items={APPS} currentId={sistema.id} />
        <TemaBoton />
      </>
    }
    account={<KapiAccountButton user={USUARIO} menu={{ onLogout: () => undefined }} />}
  />
);

const MarcoPortal = ({ sistema }: { sistema: MarcoSistema }) => {
  const [actual, setActual] = useState("inicio");
  const titulo = SECCIONES_PORTAL.find((s) => s.id === actual)?.label ?? "Inicio";
  return (
    <KapiAppFrame
      before={<KapiSkipLink />}
      scrollKey={actual}
      header={
        <Barra
          sistema={sistema}
          nav={
            sistema.inferior ? (
              <KapiNav
                aria-label="Secciones"
                items={SECCIONES_PORTAL}
                activeId={actual}
                onSelect={setActual}
              />
            ) : undefined
          }
        />
      }
      contentWidth={sistema.ancho}
      contentLabel="Contenido"
      {...(sistema.inferior
        ? { bottomNav: <KapiBottomNav items={SECCIONES_PORTAL} activeId={actual} onSelect={setActual} /> }
        : {})}
    >
      <Pagina sistema={sistema} titulo={sistema.inferior ? titulo : "Iniciar un trámite"} />
    </KapiAppFrame>
  );
};

const MarcoGestion = ({ sistema }: { sistema: MarcoSistema }) => {
  const [id, setId] = useState<GestionId>("listado");
  const nav = useKapiNav({ tree: ARBOL_GESTION, currentId: id, onNavigate: setId });
  const titulo = nav.state.breadcrumb.at(-1)?.label ?? "";
  return (
    <KapiAppFrame
      before={<KapiSkipLink />}
      scrollKey={id}
      header={
        <Barra
          sistema={sistema}
          nav={
            <KapiNav
              aria-label="Módulos"
              items={ARBOL_GESTION.map(({ id: railId, label, icon }) => ({ id: railId, label, icon }))}
              activeId={nav.state.railId}
              onSelect={nav.rail.onSelect}
            />
          }
        />
      }
      panel={<KapiNavPanel {...nav.panel} aria-label="Secciones del módulo" defaultWidth={240} />}
      // In the phone the bar hides its modules (compact): they move to the bottom tabs.
      bottomNav={
        <KapiBottomNav
          items={ARBOL_GESTION.map(({ id: railId, label, icon }) => ({ id: railId, label, icon }))}
          activeId={nav.state.railId}
          onSelect={nav.rail.onSelect}
        />
      }
      contentWidth={sistema.ancho}
      contentLabel="Contenido"
    >
      <Pagina sistema={sistema} titulo={typeof titulo === "string" ? titulo : "Gestión"} />
    </KapiAppFrame>
  );
};

const MarcoDigesto = ({ sistema }: { sistema: MarcoSistema }) => {
  const [id, setId] = useState<NormaId>("resoluciones");
  const nav = useKapiNav({ tree: ARBOL_DIGESTO, currentId: id, onNavigate: setId });
  const titulo = nav.state.breadcrumb.at(-1)?.label;
  return (
    <KapiAppFrame
      before={<KapiSkipLink />}
      scrollKey={id}
      header={<Barra sistema={sistema} />}
      panel={<KapiNavPanel {...nav.panel} aria-label="Normas" collapsedMode="mini" defaultWidth={220} />}
      contentWidth={sistema.ancho}
      contentLabel="Contenido"
    >
      <Pagina sistema={sistema} titulo={typeof titulo === "string" ? titulo : "Digesto"} />
    </KapiAppFrame>
  );
};

const SECCIONES_BIBLIOTECA = [
  { id: "catalogo", label: "Catálogo", icon: <BookOpen size={21} /> },
  { id: "prestamos", label: "Préstamos", icon: <FileText size={21} />, badge: 3, badgeLabel: "3 por vencer" },
  { id: "agenda", label: "Agenda", icon: <CalendarDays size={21} /> },
  { id: "socios", label: "Socios", icon: <Users size={21} /> }
];

/** Sin barra superior: la cáscara es la raíz y el color del sistema va en el rail. */
const MarcoBiblioteca = ({ sistema, tema }: { sistema: MarcoSistema; tema: string | null }) => {
  const [actual, setActual] = useState("catalogo");
  const titulo = SECCIONES_BIBLIOTECA.find((s) => s.id === actual)?.label ?? "Catálogo";
  return (
    <KapiShell
      institution={INSTITUCION_DEMO}
      accent={sistema.accent}
      storageNamespace="marco-demo"
      rail={
        <KapiRail
          brand={<Landmark size={20} role="img" aria-label={sistema.nombre} />}
          items={SECCIONES_BIBLIOTECA}
          activeId={actual}
          onSelect={setActual}
          accent={sistema.rail}
          footer={<KapiRailAccount user={USUARIO} open={false} onClick={() => undefined} />}
        />
      }
    >
      <TemaInicial tema={tema} />
      <Pagina sistema={sistema} titulo={titulo} />
    </KapiShell>
  );
};

/** La pantalla entera de un sistema, con su raíz: institución común y el color propio. */
export const MarcoInstitucional = ({ id, tema }: { id: string; tema: string | null }) => {
  const sistema = SISTEMAS.find((s) => s.id === id) ?? SISTEMAS[0]!;
  if (sistema.forma === "rail") return <MarcoBiblioteca sistema={sistema} tema={tema} />;
  return (
    <KapiRoot fullscreen institution={INSTITUCION_DEMO} accent={sistema.accent} storageNamespace="marco-demo">
      <TemaInicial tema={tema} />
      {sistema.forma === "superior-lateral" ? (
        <MarcoGestion sistema={sistema} />
      ) : sistema.forma === "superior-rail" ? (
        <MarcoDigesto sistema={sistema} />
      ) : (
        <MarcoPortal sistema={sistema} />
      )}
    </KapiRoot>
  );
};
