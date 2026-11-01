import { useState } from "react";
import { KapiButton, KapiSteps, type KapiStep } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Estado = "iniciado" | "revision" | "firma" | "notificado" | "archivado";

const CIRCUITO: KapiStep<Estado>[] = [
  { id: "iniciado", label: "Iniciado", description: "Evaluación de entradas · 03/10" },
  { id: "revision", label: "En revisión", description: "Secretaría General" },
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
      subtitle="KapiSteps: progreso de solo lectura de un circuito (p. ej. los estados de un trámite). Para un formulario por pasos, KapiWizard."
    >
      <DemoCard title="Vertical (default) con current">
        <KapiSteps steps={CIRCUITO} current={actual} aria-label="Circuito del trámite" />
        <div className="kapi-cluster">
          <KapiButton disabled={i <= 0} onClick={() => setActual(ORDEN[i - 1] ?? actual)}>
            Retroceder
          </KapiButton>
          <KapiButton
            variant="primary"
            disabled={i >= ORDEN.length - 1}
            onClick={() => setActual(ORDEN[i + 1] ?? actual)}
          >
            Avanzar
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Horizontal (se parte en líneas si no entra)">
        <KapiSteps
          steps={CIRCUITO}
          current={actual}
          orientation="horizontal"
          aria-label="Circuito (horizontal)"
        />
      </DemoCard>

      <DemoCard title="Estado explícito: error y tamaño sm">
        <KapiSteps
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
