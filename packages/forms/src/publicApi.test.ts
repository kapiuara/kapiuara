import { describe, expect, it } from "vitest";
import * as builder from "./builder";
import * as root from "./index";
import * as logic from "./logic";

/* La superficie pública del paquete, fijada nombre por nombre, igual que en `@kapiuara/ui`.
 *
 * Agregar, quitar o renombrar un export pone este test en rojo con el nombre exacto, así que el
 * cambio de API va en el mismo commit que la línea de esta lista: un nombre nuevo va al
 * CHANGELOG, uno que desaparece o se renombra es un cambio que rompe.
 *
 * Alcance: sólo los exports con valor en runtime. Los `export type` no existen al ejecutar, así
 * que un tipo renombrado no lo agarra este test. */
const LOGIC_RUNTIME_API = [
  // Constantes del modelo
  "KAPI_FORM_ELEMENT_TOKEN",
  "KAPI_FORM_ERROR_CODES",
  "KAPI_FORM_MAX_LONG_TEXT",
  "KAPI_FORM_MAX_QUESTIONS",
  "KAPI_FORM_MAX_SHORT_TEXT",
  "KAPI_FORM_OPERATORS_BY_TYPE",
  "KAPI_FORM_OTHER_ID",
  "KAPI_FORM_QUESTION_TYPES",
  "KAPI_FORM_SCALE_PRESETS",
  "KAPI_FORM_SCHEMA_VERSION",
  "KAPI_FORM_SUM_TOLERANCE",
  // Errores
  "KapiFormSchemaError",
  // Evaluador y lo que se deriva de él
  "evaluateQuestionnaire",
  "checkFormAnswer",
  "formItemKey",
  "getFormProgress",
  "listFormSteps",
  // Estructura
  "validateQuestionnaire",
  "migrateQuestionnaire",
  // Textos y mezcla
  "resolveText",
  "pipeText",
  "listPipeTokens",
  "shuffleItems",
  // Ayudantes que un backend o un editor necesitan iguales
  "cleanFormText",
  "isFormDate",
  "parseFormNumber",
  // Armador
  "createBuilderIds"
];

/* El armador va en su propia entrada: quien sólo responde no lo descarga. */
const BUILDER_RUNTIME_API = [
  "KapiQuestionnaireBuilder",
  "DEFAULT_QUESTIONNAIRE_BUILDER_LABELS",
  "createBuilderIds"
];

/* La raíz reexporta la lógica, sin lo del armador, y suma el recorrido en React. */
const ROOT_ONLY_RUNTIME_API: string[] = [
  // Componentes
  "KapiQuestionnaireRunner",
  "KapiQuestionnaireCover",
  "KapiQuestionnaireStatus",
  // El paso controlado y el envío que falla con texto propio
  "KAPI_QUESTIONNAIRE_COVER_STEP",
  "KapiQuestionnaireSubmitError",
  // Borrador
  "useQuestionnaireDraft",
  // Textos y estados
  "DEFAULT_QUESTIONNAIRE_LABELS",
  "KAPI_QUESTIONNAIRE_STATUSES",
  // Resultados
  "KapiQuestionnaireResults",
  "KapiQuestionResult",
  "DEFAULT_QUESTIONNAIRE_RESULTS_LABELS"
];

describe("superficie pública", () => {
  it("@kapiuara/forms/logic exporta exactamente estos nombres", () => {
    expect(Object.keys(logic).sort()).toEqual([...LOGIC_RUNTIME_API].sort());
  });

  it("@kapiuara/forms exporta la lógica y lo propio de la raíz, y nada del armador", () => {
    const shared = LOGIC_RUNTIME_API.filter((name) => !BUILDER_RUNTIME_API.includes(name));
    expect(Object.keys(root).sort()).toEqual([...shared, ...ROOT_ONLY_RUNTIME_API].sort());
  });

  it("@kapiuara/forms/builder exporta exactamente estos nombres", () => {
    expect(Object.keys(builder).sort()).toEqual([...BUILDER_RUNTIME_API].sort());
  });

  it("ningún export se llama default", () => {
    for (const entry of [root, builder]) expect(Object.keys(entry)).not.toContain("default");
  });
});
