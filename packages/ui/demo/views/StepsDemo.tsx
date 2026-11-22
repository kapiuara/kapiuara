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
  // Estado propio para la tarjeta clickeable: así apretar un paso no mueve la de los botones, y
  // la captura de la regresión visual arranca siempre igual.
  const [saltado, setSaltado] = useState<Estado>("firma");
  const i = ORDEN.indexOf(actual);

  return (
    <DemoPage
      title="Pasos (circuito)"
      subtitle="KapiSteps: el circuito de un trámite. De solo lectura por defecto; con onSelect cada paso es un botón. Para un formulario por pasos, KapiWizard."
    >
      <DemoCard title="Vertical (default) con current">
        <KapiSteps steps={CIRCUITO} current={actual} aria-label="Circuito del trámite" />
        <div className="kapi-cluster">
          <KapiButton disabled={i <= 0} onClick={() => setActual(ORDEN[i - 1] ?? actual)}>
            Retroceder
          </KapiButton>
          <KapiButton
            tone="primary"
            disabled={i >= ORDEN.length - 1}
            onClick={() => setActual(ORDEN[i + 1] ?? actual)}
          >
            Avanzar
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Con onSelect: cada paso es un botón">
        <KapiSteps
          steps={CIRCUITO.map((s) => (s.id === "archivado" ? { ...s, disabled: true } : s))}
          current={saltado}
          onSelect={setSaltado}
          orientation="horizontal"
          aria-label="Circuito al que se puede saltar"
        />
        <p className="kapi-muted">
          «Archivado» va con <code className="kapi-code">disabled</code>: es un{" "}
          <code className="kapi-code">&lt;button disabled&gt;</code>, así que el teclado lo saltea solo. El
          nombre que anuncia un lector de pantalla incluye el estado del paso.
        </p>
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
