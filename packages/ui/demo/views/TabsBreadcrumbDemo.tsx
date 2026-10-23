import { useState } from "react";
import { FileText, History, LayoutDashboard } from "lucide-react";
import { KapiuaraBreadcrumb, KapiuaraTabs, type KapiuaraTabItem } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TABS: KapiuaraTabItem[] = [
  { id: "resumen", label: "Resumen" },
  { id: "inscripciones", label: "Inscripciones" },
  { id: "historial", label: "Historial" },
  { id: "plan", label: "Plan de estudio" }
];

const TABS_COUNT: KapiuaraTabItem[] = [
  { id: "datos", label: "Datos" },
  { id: "adjuntos", label: "Adjuntos", count: 3 },
  { id: "actividad", label: "Actividad", count: 12 },
  { id: "pendientes", label: "Pendientes", count: 0 }
];

const TABS_ICON: KapiuaraTabItem[] = [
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
      subtitle="KapiuaraTabs (controlado, con flechas/Home/End) y KapiuaraBreadcrumb sobre .kapiuara-tabs y .kapiuara-breadcrumb."
    >
      <DemoCard title="KapiuaraTabs">
        <KapiuaraTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones" />
        <p className="demo-doc">Activa: {tab}</p>
      </DemoCard>

      <DemoCard title="KapiuaraTabs · con ícono">
        <KapiuaraTabs tabs={TABS_ICON} value={tabIcon} onChange={setTabIcon} aria-label="Vistas" />
      </DemoCard>

      <DemoCard title="KapiuaraTabs · con contador">
        <KapiuaraTabs
          tabs={TABS_COUNT}
          value={tabCount}
          onChange={setTabCount}
          aria-label="Secciones del trámite"
        />
        <p className="demo-doc">
          <code>count</code> pinta una píldora tras el label; el nombre accesible queda «Adjuntos 3».
        </p>
      </DemoCard>

      <DemoCard title="KapiuaraBreadcrumb">
        <KapiuaraBreadcrumb
          items={[
            { label: "Personas", onClick: () => setLast("Personas") },
            { label: "Ana Pérez", onClick: () => setLast("Ana Pérez") },
            { label: "Medicina" }
          ]}
        />
        <KapiuaraBreadcrumb
          items={[{ label: "Inicio", onClick: () => setLast("Inicio") }, { label: "Configuración" }]}
        />
        <KapiuaraBreadcrumb items={[{ label: "Solo la ubicación actual" }]} />
        {last && <p className="demo-doc">Último clic: {last}</p>}
      </DemoCard>
    </DemoPage>
  );
};
