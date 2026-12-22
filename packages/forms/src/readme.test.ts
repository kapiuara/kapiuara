import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  KAPI_FORM_QUESTION_TYPES,
  evaluateQuestionnaire,
  migrateQuestionnaire,
  validateQuestionnaire
} from "./logic";

/* El ejemplo del README es lo primero que alguien copia: tiene que ser un cuestionario de verdad. */
const readme = readFileSync(join(import.meta.dirname, "..", "README.md"), "utf8");
const example = migrateQuestionnaire(JSON.parse(/```json\n([\s\S]*?)```/.exec(readme)?.[1] ?? "null"));

it("el cuestionario de ejemplo del README se puede publicar", () => {
  expect(validateQuestionnaire(example)).toEqual([]);
});

it("el ejemplo del README muestra todos los tipos de pregunta", () => {
  const used = new Set(
    example.sections.flatMap((section) => section.questions.map((question) => question.type))
  );
  expect([...used].sort()).toEqual([...KAPI_FORM_QUESTION_TYPES].sort());
});

it("el ejemplo del README se evalúa: sin respuestas, reclama sólo lo obligatorio a la vista", () => {
  const lists = { areas: [{ id: "ventas", label: "Ventas" }] };
  const result = evaluateQuestionnaire(example, { answers: {} }, lists);
  expect(result.errors.map((e) => `${e.questionId}:${e.code}`)).toEqual(["acepta:required", "uso:required"]);
  expect(result.visible.map((item) => item.sectionId)).toEqual(["general", "por_area"]);
});
