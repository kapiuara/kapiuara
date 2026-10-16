import { useState } from "react";
import { FileText, History, LayoutDashboard } from "lucide-react";
import { CapyBreadcrumb, CapyTabs, type CapyTabItem } from "@capy/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TABS: CapyTabItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "inscripciones", label: "Inscripciones" },
  { id: "historial", label: "Historial" },
  { id: "plan", label: "Plan de estudio" }
];

const TABS_ICON: CapyTabItem[] = [
  { id: "panel", label: "Panel", icon: <LayoutDashboard size={14} /> },
  { id: "docs", label: "Documentos", icon: <FileText size={14} /> },
  { id: "hist", label: "Historial", icon: <History size={14} /> }
];

export const TabsBreadcrumbDemo = () => {
  const [tab, setTab] = useState("resumen");
  const [tabIcon, setTabIcon] = useState("panel");
  const [last, setLast] = useState("");

  return (
    <DemoPage
      title="Tabs y breadcrumb"
      subtitle="CapyTabs (controlado, con flechas/Home/End) y CapyBreadcrumb sobre .capy-tabs y .capy-breadcrumb."
    >
      <DemoCard title="CapyTabs">
        <CapyTabs tabs={TABS} active={tab} onChange={setTab} ariaLabel="Secciones" />
        <p className="demo-doc">Activa: {tab}</p>
      </DemoCard>

      <DemoCard title="CapyTabs · con ícono">
        <CapyTabs tabs={TABS_ICON} active={tabIcon} onChange={setTabIcon} ariaLabel="Vistas" />
      </DemoCard>

      <DemoCard title="CapyBreadcrumb">
        <CapyBreadcrumb
          items={[
            { label: "Personas", onClick: () => setLast("Personas") },
            { label: "Ana Pérez", onClick: () => setLast("Ana Pérez") },
            { label: "Medicina" }
          ]}
        />
        <CapyBreadcrumb
          items={[{ label: "Inicio", onClick: () => setLast("Inicio") }, { label: "Configuración" }]}
        />
        <CapyBreadcrumb items={[{ label: "Solo la ubicación actual" }]} />
        {last && <p className="demo-doc">Último clic: {last}</p>}
      </DemoCard>
    </DemoPage>
  );
};
