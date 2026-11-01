import { useState } from "react";
import { KapiButton, KapiField, KapiTagInput } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validateEmail = (text: string) => (EMAIL.test(text) ? null : `«${text}» no es un correo válido`);

export const TagInputDemo = () => {
  const [emails, setEmails] = useState<string[]>(["ana@example.com"]);
  const [codes, setCodes] = useState<string[]>([]);
  const [sent, setSent] = useState<string[] | null>(null);

  return (
    <DemoPage
      title="Etiquetas de texto"
      subtitle="KapiTagInput: varios valores en un campo. Confirma con Enter, coma, pegando una lista o al salir."
    >
      <DemoCard title="Correos con validación">
        <form
          style={{ maxWidth: 480 }}
          onSubmit={(event) => {
            event.preventDefault();
            setSent(new FormData(event.currentTarget).getAll("destinatarios") as string[]);
          }}
        >
          <KapiField
            label="Destinatarios"
            help="Separa con coma o pega una lista (uno por renglón)."
            required
            style={{ maxWidth: "none" }}
          >
            <KapiTagInput
              name="destinatarios"
              value={emails}
              onChange={setEmails}
              validate={validateEmail}
              placeholder="nombre@example.com"
            />
          </KapiField>
          <div style={{ marginTop: 12 }}>
            <KapiButton type="submit" variant="primary">
              Enviar
            </KapiButton>
          </div>
          {sent && (
            <p className="kapi-muted" style={{ marginTop: 8 }}>
              El form envió: {sent.length ? sent.join(", ") : "nada"}
            </p>
          )}
        </form>
      </DemoCard>

      <DemoCard title="Códigos con tope (máximo 3) y tamaño chico">
        <div style={{ maxWidth: 420 }}>
          <KapiTagInput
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
          <KapiTagInput aria-label="Etiquetas fijas" disabled defaultValue={["lectura", "auditoría"]} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
