import { useState } from "react";
import { Paperclip, Smile } from "lucide-react";
import { KapiComposer, KapiIconButton } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const bar = { border: "1px solid var(--kapi-border)", borderRadius: 12, overflow: "hidden" } as const;

/** Envío que siempre falla: el borrador tiene que seguir en el campo para reintentar. */
const failingSend = () => Promise.reject(new Error("Sin conexión"));

export const ChatComposerDemo = () => {
  const [last, setLast] = useState("Todavía no se envió nada.");
  const [failures, setFailures] = useState(0);

  return (
    <DemoPage
      title="Campo de escritura"
      subtitle="KapiComposer es la barra al pie del hilo: Enter envía, Shift + Enter hace un salto de línea y el campo crece hasta seis filas."
    >
      <DemoCard title="Suelto">
        <div style={bar}>
          <KapiComposer
            defaultValue="Ya lo recibí, gracias."
            onSubmit={(text) => setLast(`Enviado: ${text}`)}
          />
        </div>
        <p className="kapi-muted" role="status">
          {last}
        </p>
      </DemoCard>
      <DemoCard title="Con acciones antes y después del campo">
        <div style={bar}>
          <KapiComposer
            onSubmit={() => {}}
            leading={<KapiIconButton aria-label="Adjuntar archivo" icon={<Paperclip size={18} />} />}
            trailing={<KapiIconButton aria-label="Emoji" icon={<Smile size={18} />} />}
          />
        </div>
      </DemoCard>
      <DemoCard title="Envía con Ctrl o ⌘ + Enter">
        <div style={bar}>
          <KapiComposer
            submitOn="modifier"
            defaultValue={"Primera línea\nSegunda línea"}
            labels={{
              shortcut: "Ctrl o ⌘ + Enter envía, Enter hace un salto de línea",
              placeholder: "Escribe un mensaje largo…"
            }}
            onSubmit={() => {}}
          />
        </div>
      </DemoCard>
      <DemoCard title="Deshabilitado">
        <div style={bar}>
          <KapiComposer disabled defaultValue="No se puede escribir acá." onSubmit={() => {}} />
        </div>
      </DemoCard>
      <DemoCard title="Un envío que falla conserva el borrador">
        <div style={bar}>
          <KapiComposer
            defaultValue="Este mensaje no sale."
            onSubmit={async (text) => {
              try {
                await failingSend();
              } catch (error) {
                setFailures((n) => n + 1);
                throw error;
              }
              return text;
            }}
          />
        </div>
        <p className="kapi-muted">
          Envíalo: el envío rechaza, el texto sigue en el campo y puedes reintentar. Intentos fallidos:{" "}
          {failures}.
        </p>
      </DemoCard>
    </DemoPage>
  );
};
