import { useState } from "react";
import { BookOpen, FileText, Globe, Home, Users } from "lucide-react";
import { KapiAccessCard } from "../../src/components/layout/KapiAccessCard";
import { KapiRail } from "../../src/components/layout/KapiRail";
import {
  KapiContextPanel,
  type KapiContextPanelSection
} from "../../src/components/navigation/KapiContextPanel";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const RAIL_ITEMS = [
  { id: "home", label: "Inicio", icon: <Home size={21} strokeWidth={1.8} /> },
  { id: "people", label: "Personas", icon: <Users size={21} strokeWidth={1.8} /> },
  {
    id: "portal",
    label: "Portal institucional",
    icon: <Globe size={21} strokeWidth={1.8} />,
    href: "https://example.com",
    external: true,
    newTab: true
  }
];

const SECTIONS: KapiContextPanelSection[] = [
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
      subtitle="Ítems de Rail y ContextPanel que enlazan a otro sistema, y KapiAccessCard."
    >
      <DemoCard title="KapiRail con un ítem externo (href + external + newTab)">
        <div style={{ display: "flex", height: 300 }}>
          <KapiRail items={RAIL_ITEMS} activeId={active} onSelect={setActive} brand="C" />
        </div>
        <p className="demo-doc">
          Los ítems sin <code>href</code> siguen siendo botones; con <code>href</code> son enlaces reales.
        </p>
      </DemoCard>

      <DemoCard title="KapiContextPanel con un ítem externo">
        <div className="demo-split demo-split--ctx">
          <KapiContextPanel title="Personas" sections={SECTIONS} activeId="list" />
          <div className="demo-split__main">Contenido principal</div>
        </div>
      </DemoCard>

      <DemoCard title="KapiAccessCard · interno vs. externo">
        <div className="kapi-stacklist">
          <KapiAccessCard
            icon={<Users size={22} />}
            title="Personas"
            description="Navega dentro de la aplicación"
            onClick={() => setMsg("Acceso interno activado")}
          />
          <KapiAccessCard
            tone="success"
            icon={<BookOpen size={22} />}
            title="Documentación"
            description="Abre otro sistema en una pestaña nueva"
            href="https://example.com/wiki"
            external
            newTab
          />
          <KapiAccessCard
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
