import { useState } from "react";
import { BookOpen, FileText, Globe, Home, Users } from "lucide-react";
import { CapyAccessCard } from "../../src/components/layout/CapyAccessCard";
import { CapyRail } from "../../src/components/layout/CapyRail";
import {
  CapyContextPanel,
  type CapyContextPanelSection
} from "../../src/components/navigation/CapyContextPanel";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const RAIL_ITEMS = [
  { id: "home", label: "Inicio", icon: <Home size={21} strokeWidth={1.8} /> },
  { id: "people", label: "Personas", icon: <Users size={21} strokeWidth={1.8} /> },
  {
    id: "portal",
    label: "Portal UCU",
    icon: <Globe size={21} strokeWidth={1.8} />,
    href: "https://www.ucu.edu.uy",
    external: true,
    newTab: true
  }
];

const SECTIONS: CapyContextPanelSection[] = [
  {
    id: "main",
    items: [
      { id: "list", label: "Listado", icon: <FileText size={15} /> },
      {
        id: "wiki",
        label: "Documentación",
        icon: <BookOpen size={15} />,
        href: "https://example.com/wiki",
        external: true,
        newTab: true
      }
    ]
  }
];

export const ExternalNavDemo = () => {
  const [active, setActive] = useState("home");
  const [msg, setMsg] = useState("");

  return (
    <DemoPage
      title="Navegación externa"
      subtitle="Ítems de Rail y ContextPanel que enlazan a otro sistema, y CapyAccessCard."
    >
      <DemoCard title="CapyRail con un ítem externo (href + external + newTab)">
        <div style={{ display: "flex", height: 300 }}>
          <CapyRail items={RAIL_ITEMS} activeId={active} onSelect={setActive} brand="C" />
        </div>
        <p className="demo-doc">
          Los ítems sin <code>href</code> siguen siendo botones; con <code>href</code> son enlaces reales.
        </p>
      </DemoCard>

      <DemoCard title="CapyContextPanel con un ítem externo">
        <div className="demo-split demo-split--ctx">
          <CapyContextPanel title="Personas" sections={SECTIONS} activeId="list" />
          <div className="demo-split__main">Contenido principal</div>
        </div>
      </DemoCard>

      <DemoCard title="CapyAccessCard · interno vs. externo">
        <div className="capy-stacklist">
          <CapyAccessCard
            icon={<Users size={22} />}
            title="Personas"
            description="Navega dentro de la aplicación"
            onClick={() => setMsg("Acceso interno activado")}
          />
          <CapyAccessCard
            tone="success"
            icon={<BookOpen size={22} />}
            title="Documentación"
            description="Abre otro sistema en una pestaña nueva"
            href="https://example.com/wiki"
            external
            newTab
          />
          <CapyAccessCard
            tone="info"
            icon={<Globe size={22} />}
            title="Enlace interno con href"
            description="Mismo sistema, misma pestaña"
            href="#interno"
          />
        </div>
        {msg && <p>{msg}</p>}
      </DemoCard>
    </DemoPage>
  );
};
