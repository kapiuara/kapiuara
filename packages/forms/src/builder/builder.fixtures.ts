// Un cuestionario con todos los tipos, todas sus propiedades, una sección repetida y condiciones
// de cada clase. Contenido inventado y neutro. Va congelado: una operación que lo modifique lanza.
import type { KapiFormOption, KapiFormQuestion, KapiQuestionnaire } from "../model";
import { findQuestion } from "./draftLogic";
import type { KapiBuilderCreateId } from "./types";

export const deepFreeze = <T>(value: T): T => {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
};

const OPTIONS: KapiFormOption[] = [
  { id: "a", label: { es: "Opción A", en: "Option A" }, image: { src: "/a.png", alt: "A" } },
  { id: "b", label: "Opción B" },
  { id: "c", label: "Opción C", fixed: true }
];

/** Es publicable: `validateQuestionnaire` devuelve una lista vacía. */
export const RICH: KapiQuestionnaire = deepFreeze({
  schemaVersion: 1,
  id: "rico",
  title: { es: "Todo", en: "Everything" },
  sections: [
    {
      id: "general",
      title: "General",
      description: "Lo primero",
      questions: [
        { id: "intro", type: "info", title: "Hola" },
        { id: "nombre", type: "short_text", title: "Nombre", help: "Como quieras" },
        {
          id: "uso",
          type: "single_choice",
          title: "Uso",
          required: true,
          options: OPTIONS,
          other: true,
          otherLabel: "Otra",
          presentation: "dropdown",
          shuffleOptions: true
        },
        {
          id: "motivos",
          type: "multiple_choice",
          title: "Motivos",
          options: OPTIONS,
          min: 1,
          max: 2,
          visibleIf: {
            combine: "any",
            conditions: [
              { question: "uso", operator: "is", value: "a" },
              { question: "uso", operator: "is_not", value: "other" }
            ]
          }
        },
        { id: "nota", type: "scale", title: "Nota", preset: "nps", from: 0, to: 10, fromLabel: "Mal" }
      ]
    },
    {
      id: "por_area",
      title: "{{element.label}}",
      repeatFor: { list: "areas", allowNotApplicable: true, notApplicableLabel: "No la usé" },
      questions: [
        {
          id: "atencion",
          type: "matrix",
          title: "Atención",
          rows: [
            { id: "r1", label: "Fila 1" },
            { id: "r2", label: "Fila 2" }
          ],
          options: OPTIONS,
          multiple: true
        },
        { id: "volveria", type: "yes_no", title: "¿Volverías?" },
        {
          id: "mejora",
          type: "long_text",
          title: "¿Qué mejorarías?",
          visibleIf: {
            combine: "all",
            conditions: [
              { question: "volveria", operator: "is", value: "no" },
              { question: "nota", operator: "lte", value: "6" }
            ]
          }
        }
      ]
    },
    {
      id: "cierre",
      title: "Cierre",
      visibleIf: { combine: "all", conditions: [{ question: "motivos", operator: "contains", value: "b" }] },
      questions: [
        { id: "orden", type: "ranking", title: "Orden", options: OPTIONS, max: 2 },
        { id: "reparto", type: "constant_sum", title: "Reparto", options: OPTIONS, total: 100 },
        { id: "desde", type: "date", title: "Desde", min: "2020-01-01", max: "2026-12-31" },
        { id: "cuantos", type: "number", title: "Cuántos", min: 0, max: 50 },
        { id: "adjunto", type: "file", title: "Adjunto", maxFiles: 2, accept: [".pdf"], maxSizeMb: 5 },
        { id: "acepta", type: "consent", title: "Acepta", statement: "Acepto" }
      ]
    }
  ]
});

export const EMPTY: KapiQuestionnaire = deepFreeze({ schemaVersion: 1, title: "", sections: [] });

/** Lo que puede llegar de un borrador roto: nada de esto tiene que hacer lanzar a una operación. */
export const BROKEN = deepFreeze({
  schemaVersion: 1,
  title: null,
  sections: [
    null,
    { id: "sin_lista" },
    {
      id: "rota",
      questions: [
        7,
        null,
        { id: "x" },
        { id: "y", type: "single_choice", options: [null, 3, { id: "o1" }], visibleIf: { conditions: null } },
        { id: "z", type: "nuevo", visibleIf: { combine: "all", conditions: [null, { question: "y" }] } }
      ]
    }
  ]
}) as unknown as KapiQuestionnaire;

/** `sección: pregunta pregunta`, para comparar el orden de un vistazo. */
export const outline = (questionnaire: KapiQuestionnaire): string[] =>
  questionnaire.sections.map((s) => `${s.id}: ${s.questions.map((q) => q.id).join(" ")}`);

export const questionOf = (questionnaire: KapiQuestionnaire, id: string): KapiFormQuestion => {
  const found = findQuestion(questionnaire, id);
  if (found === undefined) throw new Error(`No question ${id}`);
  return found.question;
};

/** Ids previsibles: `n1`, `n2`… */
export const counter = (): KapiBuilderCreateId => {
  let n = 0;
  return () => `n${++n}`;
};
