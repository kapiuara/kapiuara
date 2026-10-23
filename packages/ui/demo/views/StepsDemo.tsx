import { useState } from "react";
import { KapiuaraButton, KapiuaraSteps, type KapiuaraStep } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Estado = "iniciado" | "revision" | "firma" | "notificado" | "archivado";

const CIRCUITO: KapiuaraStep<Estado>[] = [
  { id: "iniciado", label: "Iniciado", description: "Mesa de entradas · 03/10" },
  { id: "revision", label: "En revisión", description: "Secretaría Académica" },
  { id: "firma", label: "A la firma", description: "Decanato" },
  { id: "notificado", label: "Notificado" },
  { id: "archivado", label: "Archivado" }
];

const ORDEN = CIRCUITO.map((s) => s.id);

export const StepsDemo = () => {
  const [actual, setActual] = useState<Estado>("revision");
  const i = ORDEN.indexOf(actual);

  return (
    <DemoPage
      title="Pasos (circuito)"
      subtitle="KapiuaraSteps: progreso de solo lectura de un circuito (p. ej. los estados de un trámite). Para un formulario por pasos, KapiuaraWizard."
    >
      <DemoCard title="Vertical (default) con current">
        <KapiuaraSteps steps={CIRCUITO} current={actual} aria-label="Circuito del trámite" />
        <div className="kapiuara-cluster">
          <KapiuaraButton disabled={i <= 0} onClick={() => setActual(ORDEN[i - 1] ?? actual)}>
            Retroceder
          </KapiuaraButton>
          <KapiuaraButton
            variant="primary"
            disabled={i >= ORDEN.length - 1}
            onClick={() => setActual(ORDEN[i + 1] ?? actual)}
          >
            Avanzar
          </KapiuaraButton>
        </div>
      </DemoCard>

      <DemoCard title="Horizontal (se parte en líneas si no entra)">
        <KapiuaraSteps
          steps={CIRCUITO}
          current={actual}
          orientation="horizontal"
          aria-label="Circuito (horizontal)"
        />
      </DemoCard>

      <DemoCard title="Estado explícito: error y tamaño sm">
        <KapiuaraSteps
          size="sm"
          aria-label="Circuito con observación"
          steps={[
            { id: "iniciado", label: "Iniciado", status: "complete" },
            {
              id: "revision",
              label: "En revisión",
              description: "Falta el certificado analítico",
              status: "error"
            },
            { id: "firma", label: "A la firma" }
          ]}
        />
      </DemoCard>
    </DemoPage>
  );
};
