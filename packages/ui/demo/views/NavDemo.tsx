import { useState, type AnchorHTMLAttributes } from "react";
import { BarChart3, Home, Settings, Users } from "lucide-react";
import {
  KapiNav,
  KapiSegmented,
  type KapiNavItem,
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
  const link = (to: Seccion) => <DemoLink to={to} onNavigate={setRuta} />;
  const items: KapiNavItem<Seccion>[] = [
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
      subtitle="KapiNav: barra de enlaces con aspecto elegible, como el nav de Bootstrap. El activo lleva aria-current y la barra o la píldora se desliza."
    >
      <DemoCard title="Los tres aspectos">
        <div className="kapi-stack">
          <KapiNav aria-label="Secciones · underline" items={items} activeId={ruta} />
          <KapiNav aria-label="Secciones · pills" items={items} activeId={ruta} variant="pills" />
          <KapiNav aria-label="Secciones · tabs" items={items} activeId={ruta} variant="tabs" />
        </div>
        <p className="demo-doc">
          Los tres siguen la misma ruta (<code>{ruta}</code>): cada ítem trae <code>render</code> con el{" "}
          <code>&lt;Link&gt;</code> del router y <code>activeId</code> sale de la ruta.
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
