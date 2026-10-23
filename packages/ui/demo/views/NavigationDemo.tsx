import { useState } from "react";
import { Bell, FileText, Home, Settings } from "lucide-react";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraInput } from "../../src/components/inputs/KapiuaraInput";
import {
  KapiuaraCollapsiblePanel,
  KapiuaraCollapsiblePanelStripItem
} from "../../src/components/navigation/KapiuaraCollapsiblePanel";
import {
  KapiuaraContextPanel,
  type KapiuaraContextPanelSection
} from "../../src/components/navigation/KapiuaraContextPanel";
import { KapiuaraWizard, type KapiuaraWizardStep } from "../../src/components/navigation/KapiuaraWizard";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./NavigationDemo.css";

const useSteps = (): KapiuaraWizardStep[] => {
  const [name, setName] = useState("");
  return [
    {
      title: "Datos",
      desc: "Quién sos",
      validate: () => name.trim().length > 0,
      content: (
        <KapiuaraInput
          label="Nombre"
          required
          placeholder="Escribí tu nombre para avanzar"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )
    },
    { title: "Detalle", desc: "Opcional", content: <p>Segundo paso sin validación.</p> },
    { title: "Confirmar", content: <p>Listo para finalizar, {name || "…"}.</p> }
  ];
};

const SECTIONS: KapiuaraContextPanelSection[] = [
  {
    id: "main",
    items: [
      { id: "list", label: "Listado", icon: <Home size={15} /> },
      { id: "new", label: "Nuevo", icon: <FileText size={15} /> },
      { id: "alerts", label: "Requiere atención", trailing: <span className="kapiuara-chip">4</span> }
    ]
  },
  {
    id: "recent",
    label: "Recientes",
    items: [
      { id: "a", label: "Marcos Díaz", detail: "Contador Público", initials: "MD" },
      { id: "b", label: "Ana Gómez", detail: "Abogacía", initials: "AG" }
    ]
  }
];

export const NavigationDemo = () => {
  const [step, setStep] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [msg, setMsg] = useState("");
  const [side, setSide] = useState<"left" | "right">("left");
  const steps = useSteps();
  const stepsV = useSteps();

  return (
    <DemoPage title="Navegación" subtitle="KapiuaraWizard, KapiuaraContextPanel y KapiuaraCollapsiblePanel.">
      <DemoCard title={`Wizard horizontal (paso controlado: ${step + 1})`}>
        <KapiuaraWizard
          steps={steps}
          step={step}
          onStepChange={setStep}
          onFinish={() => setMsg("Wizard horizontal finalizado")}
          onCancel={() => setMsg("Wizard cancelado")}
        />
        {msg && <p>{msg}</p>}
      </DemoCard>

      <DemoCard title="Wizard vertical (estado interno)">
        <KapiuaraWizard
          steps={stepsV}
          orientation="vertical"
          finishLabel="Guardar"
          onFinish={() => setMsg("Wizard vertical guardado")}
        />
      </DemoCard>

      <DemoCard
        title={`KapiuaraContextPanel (todo por props, lado: ${side === "left" ? "izquierda" : "derecha"})`}
      >
        <div className="kapiuara-cluster">
          <KapiuaraButton onClick={() => setSide((s) => (s === "left" ? "right" : "left"))}>
            Mover panel a la {side === "left" ? "derecha" : "izquierda"}
          </KapiuaraButton>
          <span>
            <code>side</code> es una prop común (<code>&quot;left&quot;</code> o{" "}
            <code>&quot;right&quot;</code>); también existe en <code>KapiuaraContextSlot</code>.
          </span>
        </div>
        <div className="demo-split demo-split--ctx">
          <KapiuaraContextPanel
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

      <DemoCard title="KapiuaraContextPanel redimensionable (resizable)">
        <p>
          Arrastrá el borde derecho del panel (o usá ←/→ con el foco en el separador). Entre 200 y 420 px;
          sigue siendo plegable.
        </p>
        <div className="demo-split demo-split--ctx" data-testid="ctx-resizable-demo">
          <KapiuaraContextPanel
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

      <DemoCard title="KapiuaraCollapsiblePanel">
        <div className="demo-split">
          <div className="demo-split__main">Contenido principal</div>
          <KapiuaraCollapsiblePanel
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
            header={<b>Detalle</b>}
            strip={
              <>
                <KapiuaraCollapsiblePanelStripItem icon={<Bell size={17} />} label="Avisos" />
                <KapiuaraCollapsiblePanelStripItem icon={<Settings size={17} />} label="Ajustes" active />
              </>
            }
          >
            <p>Cuerpo del panel expandido.</p>
          </KapiuaraCollapsiblePanel>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
