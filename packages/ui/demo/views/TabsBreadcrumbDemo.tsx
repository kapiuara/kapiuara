import { useState, type AnchorHTMLAttributes } from "react";
import { FileText, History, LayoutDashboard } from "lucide-react";
import {
  KapiBreadcrumb,
  KapiPanelGroup,
  KapiPanelItem,
  KapiPanelList,
  KapiTabs,
  type KapiPanelGroupItem,
  type KapiTabItem
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TABS: KapiTabItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "inscripciones", label: "Inscripciones" },
  { id: "historial", label: "Historial" },
  { id: "plan", label: "Plan de estudio" }
];

const TABS_COUNT: KapiTabItem[] = [
  { id: "datos", label: "Datos" },
  { id: "adjuntos", label: "Adjuntos", count: 3 },
  { id: "actividad", label: "Actividad", count: 12 },
  { id: "pendientes", label: "Pendientes", count: 0 }
];

/** Una ficha de detalle con muchas secciones: no entran en una fila de escritorio. */
const TABS_MANY: KapiTabItem[] = [
  { id: "datos", label: "Datos generales" },
  { id: "contacto", label: "Contacto" },
  { id: "domicilios", label: "Domicilios" },
  { id: "documentos", label: "Documentos", count: 4 },
  { id: "inscripciones", label: "Inscripciones" },
  { id: "calificaciones", label: "Calificaciones" },
  { id: "pagos", label: "Pagos" },
  { id: "becas", label: "Becas" },
  { id: "tramites", label: "Trámites", count: 2 },
  { id: "historial", label: "Historial" },
  { id: "notas", label: "Notas internas" }
];

/** Five long labels of different widths in a 720px column: picks from «Más» swap tabs of other widths. */
const TABS_LONG: KapiTabItem[] = [
  { id: "estado", label: "Último estado en materias" },
  { id: "mesas", label: "Historial de mesas de examen" },
  { id: "cursadas", label: "Historial de materias cursadas" },
  { id: "provisoria", label: "Actuación provisoria" },
  { id: "promociones", label: "Promociones pendientes" }
];

const TABS_ICON: KapiTabItem[] = [
  { id: "panel", label: "Panel", icon: <LayoutDashboard size={14} /> },
  { id: "docs", label: "Documentos", icon: <FileText size={14} /> },
  { id: "hist", label: "Historial", icon: <History size={14} /> }
];

/**
 * El `<Link>` de un router, en chico: un COMPONENTE que dibuja un `<a>`, deja correr el `onClick` que le pasan
 * y navega sin recargar la página (acá, cambiando un estado). Con react-router es `<Link to="/altas" />`.
 */
const DemoLink = ({
  to,
  onNavigate,
  onClick,
  ...props
}: { to: string; onNavigate: (to: string) => void } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...props}
    href={`#${to}`}
    onClick={(event) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      onNavigate(to);
    }}
  />
);

export const TabsBreadcrumbDemo = () => {
  const [tab, setTab] = useState("resumen");
  const [tabMany, setTabMany] = useState("datos");
  const [tabLong, setTabLong] = useState("estado");
  const [tabNarrow, setTabNarrow] = useState("estado");
  const [tabIcon, setTabIcon] = useState("panel");
  const [tabCount, setTabCount] = useState("datos");
  const [last, setLast] = useState("");
  const [ruta, setRuta] = useState("/altas");
  const link = (to: string) => <DemoLink to={to} onNavigate={setRuta} />;
  const ROUTE_TABS: KapiTabItem[] = [
    { id: "/altas", label: "Altas", render: link("/altas") },
    { id: "/bajas", label: "Bajas", render: link("/bajas") }
  ];
  // Anotados con el genérico en `string` a propósito: el id activo lo manda la ruta, así que no
  // puede ser la unión de los ids escritos acá.
  const PANEL_ROUTES: KapiPanelGroupItem[] = [
    { id: "/altas", label: "Altas", render: link("/altas") },
    { id: "/bajas", label: "Bajas", render: link("/bajas") }
  ];

  return (
    <DemoPage
      title="Tabs y breadcrumb"
      subtitle="KapiTabs (controlado, con flechas/Home/End) y KapiBreadcrumb sobre .kapi-tabs y .kapi-breadcrumb."
    >
      <DemoCard title="KapiTabs · desborde a menú">
        <KapiTabs
          items={TABS_MANY}
          value={tabMany}
          onChange={setTabMany}
          overflow="menu"
          aria-label="Secciones de la ficha"
        />
        <p className="demo-doc">
          <code>overflow="menu"</code>: las pestañas que no entran pasan al botón «Más». Si eliges una desde
          el menú, ocupa el lugar de la última visible.
        </p>
      </DemoCard>

      <DemoCard title="KapiTabs · desborde a menú con nombres largos">
        <div className="demo-fit" data-demo="tabs-long-720">
          <KapiTabs
            items={TABS_LONG}
            value={tabLong}
            onChange={setTabLong}
            overflow="menu"
            aria-label="Historia académica"
          />
        </div>
        <div className="demo-tabs-narrow" data-demo="tabs-long-narrow">
          <KapiTabs
            items={TABS_LONG}
            value={tabNarrow}
            onChange={setTabNarrow}
            overflow="menu"
            aria-label="Historia académica (angosta)"
          />
        </div>
        <p className="demo-doc">
          Elegir desde «Más» una pestaña de otro ancho la trae a la fila sin que el reparto oscile; si la
          activa sola no entra, se corta con puntos suspensivos.
        </p>
      </DemoCard>

      <DemoCard title="KapiTabs">
        <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Secciones" />
        <p className="demo-doc">Activa: {tab}</p>
      </DemoCard>

      <DemoCard title="KapiTabs · con ícono">
        <KapiTabs items={TABS_ICON} value={tabIcon} onChange={setTabIcon} aria-label="Vistas" />
      </DemoCard>

      <DemoCard title="KapiTabs · con contador">
        <KapiTabs
          items={TABS_COUNT}
          value={tabCount}
          onChange={setTabCount}
          aria-label="Secciones del trámite"
        />
        <p className="demo-doc">
          <code>count</code> pinta una píldora tras el label; el nombre accesible queda «Adjuntos 3».
        </p>
      </DemoCard>

      <DemoCard title="KapiBreadcrumb">
        <KapiBreadcrumb
          aria-label="Ubicación de ejemplo con tres niveles"
          items={[
            { label: "Personas", onClick: () => setLast("Personas") },
            { label: "Ana Pérez", onClick: () => setLast("Ana Pérez") },
            { label: "Operaciones" }
          ]}
        />
        <KapiBreadcrumb
          aria-label="Ubicación de ejemplo con dos niveles"
          items={[{ label: "Inicio", onClick: () => setLast("Inicio") }, { label: "Configuración" }]}
        />
        <KapiBreadcrumb
          aria-label="Ubicación de ejemplo con un solo nivel"
          items={[{ label: "Solo la ubicación actual" }]}
        />
        {last && <p className="demo-doc">Último clic: {last}</p>}
      </DemoCard>

      <DemoCard title="Con el router · render">
        <p className="demo-doc">
          Cada ítem acepta <code>render</code> con el <code>&lt;Link&gt;</code> de tu router: navega sin
          recargar la página y conserva el rol, el estado y el teclado del componente. El contrato de la app
          sigue igual: <code>value</code>/<code>activeId</code> los decide la ruta. Ruta actual:{" "}
          <code>{ruta}</code>.
        </p>
        <KapiTabs items={ROUTE_TABS} value={ruta} onChange={setRuta} aria-label="Pestañas que son rutas" />
        <KapiBreadcrumb
          aria-label="Migas que son enlaces"
          items={[
            { label: "Inicio", render: link("/inicio") },
            { label: "Altas", render: link("/altas") },
            { label: "Detalle" }
          ]}
        />
        <KapiPanelGroup label="Trámites" defaultOpen activeId={ruta} items={PANEL_ROUTES} />
        <KapiPanelList>
          <KapiPanelItem active={ruta === "/inicio"} render={link("/inicio")}>
            Inicio
          </KapiPanelItem>
        </KapiPanelList>
      </DemoCard>
    </DemoPage>
  );
};
