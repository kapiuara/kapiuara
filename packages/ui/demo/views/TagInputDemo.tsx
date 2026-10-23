import { useState } from "react";
import { KapiuaraButton, KapiuaraField, KapiuaraTagInput } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validateEmail = (text: string) => (EMAIL.test(text) ? null : `«${text}» no es un correo válido`);

export const TagInputDemo = () => {
  const [emails, setEmails] = useState<string[]>(["ana@ucu.edu.ar"]);
  const [codes, setCodes] = useState<string[]>([]);
  const [sent, setSent] = useState<string[] | null>(null);

  return (
    <DemoPage
      title="Etiquetas de texto"
      subtitle="KapiuaraTagInput: varios valores en un campo. Confirma con Enter, coma, pegando una lista o al salir."
    >
      <DemoCard title="Correos con validación">
        <form
          style={{ maxWidth: 480 }}
          onSubmit={(event) => {
            event.preventDefault();
            setSent(new FormData(event.currentTarget).getAll("destinatarios") as string[]);
          }}
        >
          <KapiuaraField
            label="Destinatarios"
            help="Separa con coma o pega una lista (uno por renglón)."
            required
            style={{ maxWidth: "none" }}
          >
            <KapiuaraTagInput
              name="destinatarios"
              value={emails}
              onChange={setEmails}
              validate={validateEmail}
              placeholder="nombre@ucu.edu.ar"
            />
          </KapiuaraField>
          <div style={{ marginTop: 12 }}>
            <KapiuaraButton type="submit" variant="primary">
              Enviar
            </KapiuaraButton>
          </div>
          {sent && (
            <p className="kapiuara-muted" style={{ marginTop: 8 }}>
              El form envió: {sent.length ? sent.join(", ") : "nada"}
            </p>
          )}
        </form>
      </DemoCard>

      <DemoCard title="Códigos con tope (máximo 3) y tamaño chico">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraTagInput
            aria-label="Códigos de materia"
            size="sm"
            maxTags={3}
            value={codes}
            onChange={setCodes}
            placeholder="Ej.: MAT101"
          />
        </div>
      </DemoCard>

      <DemoCard title="Deshabilitado">
        <div style={{ maxWidth: 420 }}>
          <KapiuaraTagInput aria-label="Etiquetas fijas" disabled defaultValue={["lectura", "auditoría"]} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
