import { createHash } from "node:crypto";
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
  "matrix.json": 2,
  "nested.json": 7,
  "repeated.json": 8,
  "unicode.json": 9,
  "values.json": 49
};

/* Los 144 casos de la 0.1.0, byte por byte: un backend ya los replica. Un caso nuevo va en un
 * archivo nuevo o al final; uno de estos no se edita ni se reordena. */
const PUBLISHED_HASHES: Record<string, string> = {
  "conditions.json": "0f276c6a6aff29ed997b16ceff3923b0a8bcbcee2fa6f4b6ebd96f3b7a15a70e",
  "consent.json": "442978e507ffc17178a0d53b81a73621b417795acc0253cdaa338f54b75e7ca0",
  "constant_sum.json": "fe73d7805cf0ad63b266aa31a2dac982bab82b67f938ac03294e7c3da8814206",
  "extras.json": "e53b4375b9319fdfe21a2cc871b5f976e241c9b400456295e447f8d9820c1138",
  "file.json": "ad9ab3ddac4a652fec09d1a46a5cc6c5517269cf7ad34631cda00b7c0e699e9a",
  "repeated.json": "5e32c7405aadc20cdaccd581879373d20af820a271865623145af51abe23392a",
  "values.json": "f0dadda7d7c28bf3275c801bf4dfe52459526b4de00ab9832b133c8c5dcab566"
};

describe("casos de contrato", () => {
  it("están todos los archivos, con todos sus casos", () => {
    expect(Object.fromEntries(FILES.map((f) => [f, load(f).length]))).toEqual(EXPECTED_COUNTS);
  });

  it("los casos ya publicados no cambiaron ni un byte", () => {
    const hashes = Object.fromEntries(
      Object.keys(PUBLISHED_HASHES).map((f) => [
        f,
        createHash("sha256")
          .update(readFileSync(join(DIR, f)))
          .digest("hex")
      ])
    );
    expect(hashes).toEqual(PUBLISHED_HASHES);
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
