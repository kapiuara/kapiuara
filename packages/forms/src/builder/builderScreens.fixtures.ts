// Cuestionarios chicos para los tests de la pantalla.
import type { KapiFormQuestion, KapiQuestionnaire } from "../model";
import { deepFreeze } from "./builder.fixtures";

const text = (id: string, title: string): KapiFormQuestion => ({ id, type: "short_text", title });

/** Dos secciones comunes y una repetida; `motivo` y `cierre` miran a `uso`. */
export const SMALL: KapiQuestionnaire = deepFreeze({
  schemaVersion: 1,
  title: "Encuesta",
  sections: [
    {
      id: "uno",
      title: "Primera",
      questions: [
        {
          id: "uso",
          type: "single_choice",
          title: "Uso",
          options: [
            { id: "a", label: "Diario" },
            { id: "b", label: "Semanal" }
          ]
        },
        {
          id: "motivo",
          type: "short_text",
          title: "Motivo",
          required: true,
          visibleIf: { combine: "all", conditions: [{ question: "uso", operator: "is", value: "a" }] }
        },
        text("nombre", "Nombre")
      ]
    },
    {
      id: "dos",
      title: "Segunda",
      visibleIf: { combine: "all", conditions: [{ question: "uso", operator: "answered" }] },
      questions: [text("cierre", "Cierre")]
    },
    { id: "tres", title: "Por sala", repeatFor: { list: "salas" }, questions: [text("sala", "Sala")] }
  ]
});

/** Trescientas preguntas en diez secciones. */
export const LONG: KapiQuestionnaire = deepFreeze({
  schemaVersion: 1,
  title: "Larga",
  sections: Array.from({ length: 10 }, (_, s) => ({
    id: `s${s}`,
    title: `Parte ${s + 1}`,
    questions: Array.from({ length: 30 }, (_, q) => text(`q${s}_${q}`, `Pregunta ${s}-${q}`))
  }))
});
