import { useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { BarChart3, Home, Settings, Users } from "lucide-react";
import {
  KapiNav,
  KapiNavItem,
  KapiNavLink,
  KapiSegmented,
  type KapiNavEntry,
  type KapiNavJustify,
  type KapiNavVariant
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Seccion = "inicio" | "alumnos" | "reportes" | "ajustes";

/** El `<Link>` de un router, en chico: dibuja un `<a>` y navega sin recargar (acá, cambiando un estado). */
const DemoLink = ({
  to,
  onNavigate,
  onClick,
  ...props
}: { to: Seccion; onNavigate: (to: Seccion) => void } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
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

const VARIANTS: { id: KapiNavVariant; label: string }[] = [
  { id: "underline", label: "underline" },
  { id: "pills", label: "pills" },
  { id: "tabs", label: "tabs" }
];

const SECCIONES: { id: Seccion; label: string; icon: ReactNode }[] = [
  { id: "inicio", label: "Inicio", icon: <Home size={16} /> },
  { id: "alumnos", label: "Alumnos", icon: <Users size={16} /> },
  { id: "reportes", label: "Reportes", icon: <BarChart3 size={16} /> },
  { id: "ajustes", label: "Ajustes", icon: <Settings size={16} /> }
];

type Vista = "datos" | "cursadas" | "pagos";

const VISTAS: { id: Vista; label: string; texto: string }[] = [
  { id: "datos", label: "Datos personales", texto: "Nombre, documento y contacto del alumno." },
  { id: "cursadas", label: "Cursadas", texto: "Materias en curso y condición de cada una." },
  { id: "pagos", label: "Pagos", texto: "Cuotas pagadas y saldo pendiente." }
];

const JUSTIFY: { id: KapiNavJustify; label: string }[] = [
  { id: "start", label: "start" },
  { id: "center", label: "center" },
  { id: "end", label: "end" },
  { id: "fill", label: "fill" },
  { id: "justified", label: "justified" }
];

export const NavDemo = () => {
  const [ruta, setRuta] = useState<Seccion>("alumnos");
  const [variant, setVariant] = useState<KapiNavVariant>("underline");
  const [justify, setJustify] = useState<KapiNavJustify>("start");
  const [vista, setVista] = useState<Vista>("datos");
  const link = (to: Seccion) => <DemoLink to={to} onNavigate={setRuta} />;
  const items: KapiNavEntry<Seccion>[] = [
    { id: "inicio", label: "Inicio", icon: <Home size={16} />, render: link("inicio") },
    {
      id: "alumnos",
      label: "Alumnos",
      icon: <Users size={16} />,
      render: link("alumnos"),
      badge: 3,
      badgeLabel: "3 sin legajo"
    },
    { id: "reportes", label: "Reportes", icon: <BarChart3 size={16} />, render: link("reportes") },
    { id: "ajustes", label: "Ajustes", icon: <Settings size={16} />, render: link("ajustes") }
  ];

  return (
    <DemoPage
      title="Nav (underline, pills, tabs)"
      subtitle="KapiNav: contenedor de KapiNavItem + KapiNavLink, como el Nav de reactstrap, con aspecto elegible. El activo lleva aria-current y la barra o la píldora se desliza."
    >
      <DemoCard title="Compuesto: KapiNav + KapiNavItem + KapiNavLink">
        <div className="kapi-stack">
          {VARIANTS.map((v) => (
            <KapiNav key={v.id} aria-label={`Compuesto · ${v.label}`} variant={v.id}>
              {SECCIONES.map((s) => (
                <KapiNavItem key={s.id}>
                  <KapiNavLink
                    active={ruta === s.id}
                    icon={s.icon}
                    render={link(s.id)}
                    {...(s.id === "alumnos" ? { badge: 3, badgeLabel: "3 sin legajo" } : {})}
                  >
                    {s.label}
                  </KapiNavLink>
                </KapiNavItem>
              ))}
            </KapiNav>
          ))}
        </div>
        <p className="demo-doc">
          Cada pieza es suelta: <code>KapiNavItem</code> es el <code>&lt;li&gt;</code> y{" "}
          <code>KapiNavLink</code> el enlace (<code>href</code>, <code>render</code> con el{" "}
          <code>&lt;Link&gt;</code> del router, o botón con <code>onClick</code>). El activo lo marca{" "}
          <code>active</code> en el enlace, como en reactstrap.
        </p>
      </DemoCard>

      <DemoCard title='Como pestañas (role="tablist")'>
        <div className="kapi-stack">
          <KapiNav aria-label="Ficha del alumno" role="tablist" variant="tabs">
            {VISTAS.map((v) => (
              <KapiNavItem key={v.id}>
                <KapiNavLink
                  id={`ficha-tab-${v.id}`}
                  aria-controls="ficha-panel"
                  active={vista === v.id}
                  onClick={() => setVista(v.id)}
                >
                  {v.label}
                </KapiNavLink>
              </KapiNavItem>
            ))}
          </KapiNav>
          <div id="ficha-panel" role="tabpanel" aria-labelledby={`ficha-tab-${vista}`}>
            <p className="demo-doc">{VISTAS.find((v) => v.id === vista)?.texto}</p>
          </div>
        </div>
        <p className="demo-doc">
          Con <code>role=&quot;tablist&quot;</code> cada enlace es una pestaña (<code>aria-selected</code>,
          flechas entre pestañas). Si sólo quieres pestañas con sus paneles, <code>KapiTabs</code> ya los
          trae.
        </p>
      </DemoCard>

      <DemoCard title="Forma corta: items">
        <div className="kapi-stack">
          <KapiNav aria-label="Secciones · underline" items={items} activeId={ruta} />
          <KapiNav aria-label="Secciones · pills" items={items} activeId={ruta} variant="pills" />
          <KapiNav aria-label="Secciones · tabs" items={items} activeId={ruta} variant="tabs" />
        </div>
        <p className="demo-doc">
          La misma barra con <code>items</code>. Todas siguen la misma ruta (<code>{ruta}</code>): cada ítem
          trae <code>render</code> con el <code>&lt;Link&gt;</code> del router y <code>activeId</code> sale de
          la ruta.
        </p>
      </DemoCard>

      <DemoCard title="Aspecto y reparto del ancho">
        <div className="kapi-stack">
          <div className="kapi-cluster">
            <KapiSegmented
              aria-label="Variante"
              items={VARIANTS}
              value={variant}
              onChange={setVariant}
              size="sm"
            />
            <KapiSegmented
              aria-label="Reparto"
              items={JUSTIFY}
              value={justify}
              onChange={setJustify}
              size="sm"
            />
          </div>
          <KapiNav
            aria-label="Secciones · configurable"
            items={items}
            activeId={ruta}
            variant={variant}
            justify={justify}
          />
        </div>
      </DemoCard>

      <DemoCard title="Escala y tono">
        <div className="kapi-stack">
          <KapiNav
            aria-label="Chica"
            items={items}
            activeId={ruta}
            variant="pills"
            size="sm"
            tone="success"
          />
          <KapiNav aria-label="Grande" items={items} activeId={ruta} size="lg" tone="danger" />
        </div>
      </DemoCard>

      <DemoCard title="Vertical">
        <div className="kapi-cluster" style={{ alignItems: "flex-start" }}>
          <div style={{ width: 200 }}>
            <KapiNav aria-label="Lateral · underline" items={items} activeId={ruta} orientation="vertical" />
          </div>
          <div style={{ width: 200 }}>
            <KapiNav
              aria-label="Lateral · pills"
              items={items}
              activeId={ruta}
              orientation="vertical"
              variant="pills"
            />
          </div>
          <div style={{ width: 200 }}>
            <KapiNav
              aria-label="Lateral · tabs"
              items={items}
              activeId={ruta}
              orientation="vertical"
              variant="tabs"
            />
          </div>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
