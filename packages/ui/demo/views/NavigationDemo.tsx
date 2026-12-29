import { useState } from "react";
import { Bell, FileText, Home, Settings } from "lucide-react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import {
  KapiCollapsiblePanel,
  KapiCollapsiblePanelStripItem
} from "../../src/components/navigation/KapiCollapsiblePanel";
import {
  KapiContextPanel,
  type KapiContextPanelSection
} from "../../src/components/navigation/KapiContextPanel";
import { KapiWizard, type KapiWizardStep } from "../../src/components/navigation/KapiWizard";
import { KapiBox } from "../../src/components/layout/KapiBox";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import "./NavigationDemo.css";

const useSteps = (): KapiWizardStep[] => {
  const [name, setName] = useState("");
  return [
    {
      title: "Datos",
      desc: "Quién eres",
      validate: () => name.trim().length > 0,
      content: (
        <KapiInput
          label="Nombre"
          required
          placeholder="Escribe tu nombre para avanzar"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )
    },
    { title: "Detalle", desc: "Opcional", content: <p>Segundo paso sin validación.</p> },
    { title: "Confirmar", content: <p>Listo para finalizar, {name || "…"}.</p> }
  ];
};

/* Seis pasos en un contenedor angosto: la lista no entra y el asistente muestra la cabecera compacta. */
const SIX_STEPS: KapiWizardStep[] = [
  "Identidad",
  "Datos personales",
  "Académica",
  "Documentación",
  "Antecedentes",
  "Confirmar"
].map((title) => ({ title, content: <p>Contenido del paso «{title}».</p> }));

/* Un paso largo: lo suficiente para que la barra sticky se pegue en la zona de 340px. */
const LONG_STEPS: KapiWizardStep[] = [
  {
    title: "Datos",
    content: (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <KapiInput key={i} label={`Campo ${i + 1}`} />
        ))}
      </div>
    )
  },
  { title: "Confirmar", content: <p>Listo para finalizar.</p> }
];

const SECTIONS: KapiContextPanelSection[] = [
  {
    id: "main",
    items: [
      { id: "list", label: "Listado", icon: <Home size={15} /> },
      { id: "new", label: "Nuevo", icon: <FileText size={15} /> },
      { id: "alerts", label: "Requiere atención", trailing: <span className="kapi-chip">4</span> }
    ]
  },
  {
    id: "recent",
    label: "Recientes",
    items: [
      { id: "a", label: "Marcos Díaz", detail: "Administración", initials: "MD" },
      { id: "b", label: "Ana Gómez", detail: "Cumplimiento", initials: "AG" }
    ]
  }
];

const TABS: KapiTabItem<"wizard" | "paneles">[] = [
  { id: "wizard", label: "Wizard" },
  { id: "paneles", label: "Paneles" }
];

export const NavigationDemo = () => {
  const [step, setStep] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [msg, setMsg] = useState("");
  const [side, setSide] = useState<"left" | "right">("left");
  const steps = useSteps();
  const stepsV = useSteps();
  // Dos familias distintas en una misma vista: sin pestañas eran dos pantallas y media de scroll.
  const [tab, setTab] = useState<"wizard" | "paneles">("wizard");

  return (
    <DemoPage title="Navegación" subtitle="KapiWizard, KapiContextPanel y KapiCollapsiblePanel.">
      <KapiTabs items={TABS} value={tab} onChange={setTab} aria-label="Familias de navegación" />
      <DemoCard title="KapiTabs wrap · bajan de renglón en vez de scrollear">
        <KapiBox maxWidth={280}>
          <KapiTabs
            wrap
            aria-label="Secciones de la norma"
            items={[
              { id: "texto", label: "Texto vigente" },
              { id: "modif", label: "Modificaciones" },
              { id: "antecedentes", label: "Antecedentes" },
              { id: "anexos", label: "Anexos" }
            ]}
          />
        </KapiBox>
      </DemoCard>
      {tab === "wizard" && (
        <>
          <DemoCard title={`Wizard horizontal (paso controlado: ${step + 1})`}>
            <KapiWizard
              steps={steps}
              step={step}
              onStepChange={setStep}
              onFinish={() => setMsg("Wizard horizontal finalizado")}
              onClose={() => setMsg("Wizard cancelado")}
            />
            {msg && <p>{msg}</p>}
          </DemoCard>

          <DemoCard title="Wizard angosto (6 pasos en 380px): «Paso 2 de 6 · título» y barra de avance">
            <KapiBox maxWidth={380}>
              <KapiWizard steps={SIX_STEPS} defaultStep={1} />
            </KapiBox>
          </DemoCard>

          <DemoCard title="Wizard sticky · navVariant bar (default): la franja, alineada con los campos">
            <div
              className="demo-wz-scroll"
              tabIndex={0}
              role="region"
              aria-label="Wizard con barra en franja"
            >
              <KapiWizard steps={LONG_STEPS} sticky />
            </div>
          </DemoCard>

          <DemoCard title='Wizard sticky · navVariant="floating": card flotante sobre el fondo'>
            <div className="demo-wz-scroll" tabIndex={0} role="region" aria-label="Wizard con barra flotante">
              <KapiWizard steps={LONG_STEPS} sticky navVariant="floating" />
            </div>
          </DemoCard>

          <DemoCard title="Wizard vertical (estado interno)">
            <KapiWizard
              steps={stepsV}
              orientation="vertical"
              finishLabel="Guardar"
              onFinish={() => setMsg("Wizard vertical guardado")}
            />
          </DemoCard>
        </>
      )}

      {tab === "paneles" && (
        <>
          <DemoCard
            title={`KapiContextPanel (todo por props, lado: ${side === "left" ? "izquierda" : "derecha"})`}
          >
            <div className="kapi-cluster">
              <KapiButton onClick={() => setSide((s) => (s === "left" ? "right" : "left"))}>
                Mover panel a la {side === "left" ? "derecha" : "izquierda"}
              </KapiButton>
              <span>
                <code>side</code> es una prop común (<code>&quot;left&quot;</code> o{" "}
                <code>&quot;right&quot;</code>); también existe en <code>KapiContextSlot</code>.
              </span>
            </div>
            <div className="demo-split demo-split--ctx">
              <KapiContextPanel
                aria-label="Panel contextual (lado configurable)"
                title="Personas"
                side={side}
                sections={SECTIONS}
                activeId="list"
                search={{ placeholder: "Buscar persona…" }}
                hint="Contenido 100% parametrizable."
                defaultCollapsed={false}
              />
              <div className="demo-split__main">Contenido principal</div>
            </div>
          </DemoCard>

          <DemoCard title="KapiContextPanel redimensionable (resizable)">
            <p>
              Arrastra el borde derecho del panel (o usa ←/→ con el foco en el separador). Entre 200 y 420 px;
              sigue siendo plegable.
            </p>
            <div className="demo-split demo-split--ctx" data-testid="ctx-resizable-demo">
              <KapiContextPanel
                aria-label="Panel contextual redimensionable"
                title="Personas"
                resizable
                sections={SECTIONS}
                activeId="list"
                hint="Redimensionable y plegable."
                defaultCollapsed={false}
              />
              <div className="demo-split__main">Contenido principal</div>
            </div>
          </DemoCard>

          <DemoCard title="KapiCollapsiblePanel">
            <div className="demo-split">
              <div className="demo-split__main">Contenido principal</div>
              <KapiCollapsiblePanel
                collapsed={collapsed}
                onCollapsedChange={setCollapsed}
                header={<b>Detalle</b>}
                strip={
                  <>
                    <KapiCollapsiblePanelStripItem icon={<Bell size={17} />} label="Avisos" />
                    <KapiCollapsiblePanelStripItem icon={<Settings size={17} />} label="Ajustes" active />
                  </>
                }
              >
                <p>Cuerpo del panel expandido.</p>
              </KapiCollapsiblePanel>
            </div>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
