import { useState } from "react";
import {
  KapiStack,
  KapiVariableText,
  fillVariables,
  missingVariables,
  type KapiVariable
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const VARIABLES: KapiVariable[] = [
  { name: "fecha", label: "Fecha de hoy", example: "23 de diciembre" },
  { name: "nombre", label: "Nombre de la persona", group: "Persona", example: "Ana", required: true },
  { name: "correo", label: "Dirección de correo", group: "Persona", example: "ana@correo.example" },
  { name: "pedido", label: "Número de pedido", group: "Pedido", example: "1042", required: true },
  { name: "retiro", label: "Lugar de retiro", group: "Pedido", example: "Depósito central" }
];

export const VariableTextDemo = () => {
  const [subject, setSubject] = useState("Tu pedido {{pedido}} está listo");
  const [body, setBody] = useState(
    "Hola {{nombre}}:\n\nYa puedes retirar tu pedido {{pedido}} en {{retiro}}.\nTe esperamos hasta el {{fecha_limite}}."
  );
  const [short, setShort] = useState("Hola, tu pedido está listo.");
  const missing = missingVariables(short, VARIABLES);
  return (
    <DemoPage
      title="Texto con variables"
      subtitle="Texto plano con {{variables}} dibujadas como fichas. Se insertan desde la lista o escribiendo {{."
    >
      <DemoCard title="Asunto y mensaje">
        <KapiStack gap="md">
          <KapiVariableText label="Asunto" variables={VARIABLES} value={subject} onChange={setSubject} />
          <KapiVariableText
            label="Mensaje"
            help="Escribe {{ para buscar una variable."
            multiline
            variables={VARIABLES}
            value={body}
            onChange={setBody}
          />
        </KapiStack>
      </DemoCard>
      <DemoCard title="Con los ejemplos">
        <KapiStack gap="xs">
          <strong className="kapi-strong">{fillVariables(subject, VARIABLES)}</strong>
          <span className="kapi-muted">{fillVariables(body, VARIABLES)}</span>
        </KapiStack>
      </DemoCard>
      <DemoCard title="Obligatorias que faltan, sólo lectura y deshabilitado">
        <KapiStack gap="md">
          <KapiVariableText
            label="Aviso corto"
            required
            variables={VARIABLES}
            value={short}
            onChange={setShort}
            error={
              missing.length > 0 &&
              `Falta en el texto: ${missing.map((variable) => variable.label).join(", ")}.`
            }
          />
          <KapiVariableText label="Sólo lectura" readOnly variables={VARIABLES} value={subject} />
          <KapiVariableText label="Deshabilitado" disabled variables={VARIABLES} value={subject} />
        </KapiStack>
      </DemoCard>
    </DemoPage>
  );
};
