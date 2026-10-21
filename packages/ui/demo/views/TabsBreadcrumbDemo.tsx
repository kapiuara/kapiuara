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

const TABS_COUNT: CapyTabItem[] = [
  { id: "datos", label: "Datos" },
  { id: "adjuntos", label: "Adjuntos", count: 3 },
  { id: "actividad", label: "Actividad", count: 12 },
  { id: "pendientes", label: "Pendientes", count: 0 }
];

const TABS_ICON: CapyTabItem[] = [
  { id: "panel", label: "Panel", icon: <LayoutDashboard size={14} /> },
  { id: "docs", label: "Documentos", icon: <FileText size={14} /> },
  { id: "hist", label: "Historial", icon: <History size={14} /> }
];

export const TabsBreadcrumbDemo = () => {
  const [tab, setTab] = useState("resumen");
  const [tabIcon, setTabIcon] = useState("panel");
  const [tabCount, setTabCount] = useState("datos");
  const [last, setLast] = useState("");

  return (
    <DemoPage
      title="Tabs y breadcrumb"
      subtitle="CapyTabs (controlado, con flechas/Home/End) y CapyBreadcrumb sobre .capy-tabs y .capy-breadcrumb."
    >
      <DemoCard title="CapyTabs">
        <CapyTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones" />
        <p className="demo-doc">Activa: {tab}</p>
      </DemoCard>

      <DemoCard title="CapyTabs · con ícono">
        <CapyTabs tabs={TABS_ICON} value={tabIcon} onChange={setTabIcon} aria-label="Vistas" />
      </DemoCard>

      <DemoCard title="CapyTabs · con contador">
        <CapyTabs
          tabs={TABS_COUNT}
          value={tabCount}
          onChange={setTabCount}
          aria-label="Secciones del trámite"
        />
        <p className="demo-doc">
          <code>count</code> pinta una píldora tras el label; el nombre accesible queda «Adjuntos 3».
        </p>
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
