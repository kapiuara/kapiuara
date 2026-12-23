// Interno: leer y reescribir un borrador sin suponer que está bien armado. Un borrador puede traer
// una sección sin preguntas, un `null` en una lista o ids que faltan: acá se decide una sola vez
// cómo se atraviesa eso, y lo que no se entiende queda donde estaba.
import type { KapiFormQuestion, KapiFormRule, KapiFormSection, KapiQuestionnaire } from "../model";
import type {
  KapiBuilderChange,
  KapiBuilderCreated,
  KapiBuilderOwner,
  KapiBuilderRefusal,
  KapiBuilderTarget
} from "./types";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const listOf = <T>(value: readonly T[] | null | undefined): readonly T[] =>
  Array.isArray(value) ? (value as readonly T[]) : [];

export const sectionsOf = (questionnaire: KapiQuestionnaire): readonly KapiFormSection[] =>
  listOf(questionnaire?.sections);

export const questionsOf = (section: KapiFormSection): readonly KapiFormQuestion[] =>
  isRecord(section) ? listOf(section.questions) : [];

export const conditionsOf = (
  rule: KapiFormRule | null | undefined
): readonly KapiFormRule["conditions"][number][] => listOf(rule?.conditions);

export const isRepeated = (section: KapiFormSection): boolean =>
  section.repeatFor !== undefined && section.repeatFor !== null;

/** La posición de lo que tiene ese id, o -1. */
export const indexOfId = (items: readonly unknown[], id: string): number =>
  items.findIndex((item) => isRecord(item) && item["id"] === id);

/** Los ids de una lista, sin lo que no tiene. */
export const idsOf = (items: readonly unknown[]): Set<string> =>
  new Set(items.flatMap((item) => (isRecord(item) && typeof item["id"] === "string" ? [item["id"]] : [])));

export const allQuestions = (questionnaire: KapiQuestionnaire): KapiFormQuestion[] =>
  sectionsOf(questionnaire).flatMap((section) => questionsOf(section).filter(isRecord) as KapiFormQuestion[]);

/** Una pregunta y dónde está. */
export type Located = {
  question: KapiFormQuestion;
  index: number;
  section: KapiFormSection;
  sectionIndex: number;
};

export const findQuestion = (questionnaire: KapiQuestionnaire, id: string): Located | undefined => {
  const sections = sectionsOf(questionnaire);
  for (const [sectionIndex, section] of sections.entries()) {
    const questions = questionsOf(section);
    const index = indexOfId(questions, id);
    if (index !== -1) return { question: questions[index] as KapiFormQuestion, index, section, sectionIndex };
  }
  return undefined;
};

export const findSection = (questionnaire: KapiQuestionnaire, id: string): KapiFormSection | undefined => {
  const sections = sectionsOf(questionnaire);
  return sections[indexOfId(sections, id)];
};

export const findOwner = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner
): KapiFormSection | KapiFormQuestion | undefined =>
  owner.kind === "section"
    ? findSection(questionnaire, owner.sectionId)
    : findQuestion(questionnaire, owner.questionId)?.question;

/** Un índice dentro de `0..length`. Sin valor, o con algo que no es un número, el final. */
export const clampIndex = (index: number | undefined, length: number): number =>
  index === undefined || Number.isNaN(index) ? length : Math.min(Math.max(Math.trunc(index), 0), length);

export const insertAt = <T>(items: readonly T[], index: number | undefined, added: readonly T[]): T[] => {
  const at = clampIndex(index, items.length);
  return [...items.slice(0, at), ...added, ...items.slice(at)];
};

export const removeAt = <T>(items: readonly T[], index: number): T[] => items.filter((_, i) => i !== index);

export const replaceAt = <T>(items: readonly T[], index: number, item: T): T[] =>
  items.map((old, i) => (i === index ? item : old));

/** La lista con un elemento en otra posición, contada en el orden que resulta. */
export const moveAt = <T>(items: readonly T[], from: number, to: number | undefined): readonly T[] => {
  const rest = removeAt(items, from);
  return clampIndex(to, rest.length) === from ? items : insertAt(rest, to, [items[from] as T]);
};

/** El id de lo que queda más cerca del hueco: lo que sigue y, si no hay nada, lo anterior. */
export const nearestId = (items: readonly unknown[], index: number): string | undefined => {
  const next = [...idsOf(items.slice(index))][0];
  return next ?? [...idsOf(items.slice(0, index))].pop();
};

export const withSections = (
  questionnaire: KapiQuestionnaire,
  sections: readonly KapiFormSection[]
): KapiQuestionnaire => ({ ...questionnaire, sections: [...sections] });

export const withQuestions = (
  questionnaire: KapiQuestionnaire,
  sectionIndex: number,
  questions: readonly KapiFormQuestion[]
): KapiQuestionnaire => {
  const sections = sectionsOf(questionnaire);
  const section = { ...(sections[sectionIndex] as KapiFormSection), questions: [...questions] };
  return withSections(questionnaire, replaceAt(sections, sectionIndex, section));
};

export const withQuestion = (
  questionnaire: KapiQuestionnaire,
  { section, sectionIndex, index }: Located,
  question: KapiFormQuestion
): KapiQuestionnaire =>
  withQuestions(questionnaire, sectionIndex, replaceAt(questionsOf(section), index, question));

/** El cuestionario con otra regla en una sección o una pregunta. Con `undefined`, sin regla. */
export const withRule = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  rule: KapiFormRule | undefined
): KapiQuestionnaire => {
  if (owner.kind === "question") {
    const found = findQuestion(questionnaire, owner.questionId);
    return found === undefined
      ? questionnaire
      : withQuestion(questionnaire, found, patchRecord(found.question, { visibleIf: rule }));
  }
  const sections = sectionsOf(questionnaire);
  const index = indexOfId(sections, owner.sectionId);
  if (index === -1) return questionnaire;
  const section = patchRecord(sections[index] as KapiFormSection, { visibleIf: rule });
  return withSections(questionnaire, replaceAt(sections, index, section));
};

/**
 * Un objeto con algunas propiedades cambiadas; las que van en `undefined` se quitan y el resto
 * queda como estaba. Si nada cambia, devuelve el mismo objeto.
 */
export const patchRecord = <T extends object>(
  target: T,
  patch: object,
  accepts: (key: string) => boolean = () => true
): T => {
  const next = { ...target } as Record<string, unknown>;
  let changed = false;
  for (const [key, value] of Object.entries(patch)) {
    if (!accepts(key) || (value === undefined ? !(key in next) : next[key] === value)) continue;
    changed = true;
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return changed ? (next as T) : target;
};

/** Si un lugar existe en ese cuestionario. */
export const targetExists = (questionnaire: KapiQuestionnaire, target: KapiBuilderTarget): boolean => {
  switch (target.kind) {
    case "questionnaire":
      return true;
    case "condition":
      return conditionsOf(findOwner(questionnaire, target.owner)?.visibleIf).length > target.index;
    case "option": {
      const question = findQuestion(questionnaire, target.questionId)?.question;
      const list = (question as Record<string, unknown> | undefined)?.[target.list];
      return indexOfId(listOf(list as unknown[] | undefined), target.optionId) !== -1;
    }
    default:
      return findOwner(questionnaire, target) !== undefined;
  }
};

/** El lugar de un problema de `validateQuestionnaire`: las posiciones y la ruta desde ahí. */
export const parseIssuePath = (
  path: string
): { section: number; question: number | null; rest: string } | null => {
  const match = /^sections\[(\d+)\](?:\.questions\[(\d+)\])?\.?(.*)$/.exec(path);
  if (match === null) return null;
  return {
    section: Number(match[1]),
    question: match[2] === undefined ? null : Number(match[2]),
    rest: match[3] ?? ""
  };
};

export const changed = (
  questionnaire: KapiQuestionnaire,
  focus: KapiBuilderTarget | null,
  created: KapiBuilderCreated[] = [],
  removedConditions = 0
): KapiBuilderChange => ({ questionnaire, focus, created, removedConditions, refused: null });

export const refuse = (
  questionnaire: KapiQuestionnaire,
  code: KapiBuilderRefusal["code"],
  reason?: string
): KapiBuilderChange => ({
  ...changed(questionnaire, null),
  refused: reason === undefined ? { code } : { code, reason }
});
