import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateQuestionnaire, formItemKey, validateQuestionnaire } from "./logic";
import type { KapiFormAnswers, KapiFormLists, KapiQuestionnaire } from "./logic";

/* Los casos de contrato: la misma tabla que corre cualquier backend que valide estos
 * cuestionarios (ver `testdata/logic/README.md`). Cambiar la lógica es cambiar primero un caso. */
type ContractCase = {
  name: string;
  questionnaire: KapiQuestionnaire;
  lists?: KapiFormLists;
  input: KapiFormAnswers;
  visible: string[];
  errors: string[];
  cleaned?: KapiFormAnswers;
};

const DIR = join(import.meta.dirname, "..", "testdata", "logic");
const FILES = readdirSync(DIR)
  .filter((f) => f.endsWith(".json"))
  .sort();
const load = (file: string) => JSON.parse(readFileSync(join(DIR, file), "utf8")) as ContractCase[];

/* Cuántos casos trae cada archivo. Los tres primeros son la traducción uno a uno de la tabla de
 * origen: si un número baja, se perdió un caso, y eso se decide acá y no por descuido. */
const EXPECTED_COUNTS: Record<string, number> = {
  "conditions.json": 36,
  "consent.json": 7,
  "constant_sum.json": 14,
  "extras.json": 16,
  "file.json": 14,
  "repeated.json": 8,
  "values.json": 49
};

describe("casos de contrato", () => {
  it("están todos los archivos, con todos sus casos", () => {
    expect(Object.fromEntries(FILES.map((f) => [f, load(f).length]))).toEqual(EXPECTED_COUNTS);
  });

  describe.each(FILES)("%s", (file) => {
    const cases = load(file);

    it("no repite nombres de caso", () => {
      expect(new Set(cases.map((c) => c.name)).size).toBe(cases.length);
    });

    it.each(cases)("$name", (c) => {
      const result = evaluateQuestionnaire(c.questionnaire, c.input, c.lists);
      expect(
        result.visible.flatMap((item) => item.questionIds.map((id) => formItemKey(id, item.elementId)))
      ).toEqual(c.visible);
      expect(result.errors.map((e) => `${formItemKey(e.questionId, e.elementId)}:${e.code}`)).toEqual(
        c.errors
      );
      if (c.cleaned !== undefined) expect(result.cleaned).toEqual(c.cleaned);
    });

    it.each(cases)("$name: el cuestionario del caso es publicable", (c) => {
      expect(validateQuestionnaire(c.questionnaire)).toEqual([]);
    });
  });
});
