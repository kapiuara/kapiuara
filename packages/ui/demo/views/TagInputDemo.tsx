import { useState } from "react";
import { CapyButton, CapyField, CapyTagInput } from "@capy/ui";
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
      subtitle="CapyTagInput: varios valores en un campo. Confirma con Enter, coma, pegando una lista o al salir."
    >
      <DemoCard title="Correos con validación">
        <form
          style={{ maxWidth: 480 }}
          onSubmit={(event) => {
            event.preventDefault();
            setSent(new FormData(event.currentTarget).getAll("destinatarios") as string[]);
          }}
        >
          <CapyField
            label="Destinatarios"
            help="Separa con coma o pega una lista (uno por renglón)."
            required
            style={{ maxWidth: "none" }}
          >
            <CapyTagInput
              name="destinatarios"
              value={emails}
              onChange={setEmails}
              validate={validateEmail}
              placeholder="nombre@ucu.edu.ar"
            />
          </CapyField>
          <div style={{ marginTop: 12 }}>
            <CapyButton type="submit" variant="primary">
              Enviar
            </CapyButton>
          </div>
          {sent && (
            <p className="capy-muted" style={{ marginTop: 8 }}>
              El form envió: {sent.length ? sent.join(", ") : "nada"}
            </p>
          )}
        </form>
      </DemoCard>

      <DemoCard title="Códigos con tope (máximo 3) y tamaño chico">
        <div style={{ maxWidth: 420 }}>
          <CapyTagInput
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
          <CapyTagInput aria-label="Etiquetas fijas" disabled defaultValue={["lectura", "auditoría"]} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
