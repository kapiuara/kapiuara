import { describe, expect, expectTypeOf, it } from "vitest";
import type { KapiLabelsOverride } from "@kapiuara/ui";
import type { KapiFormQuestion } from "../model";
import { DEFAULT_QUESTIONNAIRE_LABELS } from "./labels";
import type { KapiQuestionnaireErrorText, KapiQuestionnaireLabels, KapiQuestionnaireLimit } from "./labels";

type Overrides = KapiLabelsOverride<KapiQuestionnaireLabels>;

/* Los tipos los verifica `tsc --noEmit`; en runtime este archivo sólo confirma que carga. */
describe("KapiQuestionnaireLabels · types", () => {
  it("the overrides written for 0.2.0 still compile: plain texts and functions without the question", () => {
    const old: Overrides = {
      errorRequired: "Falta",
      errorFormat: "Formato",
      errorOption: "Opción",
      errorOther: "Otro",
      errorIncomplete: "Incompleta",
      errorTooLong: (max) => `Máximo ${max}`,
      errorRange: (min, max) => `De ${min} a ${max}`,
      errorCount: (min, max) => `Entre ${min} y ${max}`,
      errorSum: (total) => `Suma ${total}`,
      errorSize: (maxSizeMb) => `Hasta ${maxSizeMb} MB`
    };
    const noArguments: Overrides = { errorRange: () => "Fuera de rango", errorTooLong: () => "Largo" };
    expect(old).toBeDefined();
    expect(noArguments).toBeDefined();
  });

  it("every error label can take the question, typed, as its last argument", () => {
    const typed: Overrides = {
      errorRequired: (question) => question.type,
      errorFormat: (question) =>
        question.type === "date" ? "Escribe una fecha válida" : "Escribe un número",
      errorOption: (question) => question.id,
      errorOther: (question) => question.id,
      errorIncomplete: (question) =>
        question.type === "ranking" ? "Ordena todas las opciones" : "Responde todas las filas",
      errorTooLong: (max, question) => `${question.id} ${max}`,
      errorRange: (min, max, question) => `${question.id} ${min} ${max}`,
      errorCount: (min, max, question) => `${question.id} ${min} ${max}`,
      errorSum: (total, question) => `${question.id} ${total}`,
      errorSize: (maxSizeMb, question) => `${question.id} ${maxSizeMb}`
    };
    expect(typed).toBeDefined();

    expectTypeOf<KapiQuestionnaireLabels["errorFormat"]>().toEqualTypeOf<KapiQuestionnaireErrorText>();
    expectTypeOf<KapiQuestionnaireLabels["errorIncomplete"]>().toEqualTypeOf<KapiQuestionnaireErrorText>();
    expectTypeOf<KapiQuestionnaireLabels["errorOption"]>().toEqualTypeOf<KapiQuestionnaireErrorText>();
    expectTypeOf<KapiQuestionnaireLabels["errorRange"]>().parameters.toEqualTypeOf<
      [KapiQuestionnaireLimit, KapiQuestionnaireLimit, KapiFormQuestion]
    >();
    expectTypeOf<KapiQuestionnaireLabels["errorTooLong"]>().parameters.toEqualTypeOf<
      [number, KapiFormQuestion]
    >();
  });

  it("an error text that is neither a text nor a function of the question is rejected", () => {
    // @ts-expect-error un número no es un texto de error
    const wrong: Overrides = { errorFormat: 3 };
    // @ts-expect-error la función recibe la pregunta, no un número
    const wrongArgument: Overrides = { errorFormat: (max: number) => `${max}` };
    expect([wrong, wrongArgument]).toHaveLength(2);
  });

  it("the default texts stay plain strings: reading one does not need a type check", () => {
    expectTypeOf(DEFAULT_QUESTIONNAIRE_LABELS.errorFormat).toEqualTypeOf<string>();
    expectTypeOf(DEFAULT_QUESTIONNAIRE_LABELS.errorRequired).toEqualTypeOf<string>();
    expectTypeOf(DEFAULT_QUESTIONNAIRE_LABELS.errorIncomplete).toEqualTypeOf<string>();
    expectTypeOf(DEFAULT_QUESTIONNAIRE_LABELS.clearAnswer).toEqualTypeOf<string>();
    expectTypeOf(DEFAULT_QUESTIONNAIRE_LABELS).toExtend<KapiQuestionnaireLabels>();
  });
});
