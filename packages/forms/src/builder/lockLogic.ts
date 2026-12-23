// Los candados: lo que la app dice que no se puede cambiar de una pregunta, y por qué. Las
// operaciones usan estas mismas funciones, así lo que la pantalla deshabilita es lo que se impide.
import type { KapiQuestionnaire } from "../model";
import { readOwn } from "../own";
import { findQuestion, findSection, isRecord, isRepeated, questionsOf } from "./draftLogic";
import type { KapiBuilderFixed, KapiBuilderLocks } from "./types";

const reasonOf = (
  questionId: string,
  fixed: KapiBuilderFixed,
  locks: KapiBuilderLocks | undefined
): string | null => {
  const lock = readOwn(locks, questionId);
  return lock?.fixes?.includes(fixed) === true ? (lock.reason ?? "") : null;
};

/** Por qué no se puede cambiar el tipo de una pregunta, o `null` si se puede. */
export const typeLockReason = (questionId: string, locks?: KapiBuilderLocks): string | null =>
  reasonOf(questionId, "type", locks);

/** Por qué una pregunta no se puede llevar a esa sección, o `null` si se puede. */
export const moveLockReason = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  sectionId: string,
  locks?: KapiBuilderLocks
): string | null => {
  const from = findQuestion(questionnaire, questionId)?.section;
  const to = findSection(questionnaire, sectionId);
  if (from === undefined || to === undefined || isRepeated(from) === isRepeated(to)) return null;
  return reasonOf(questionId, "repeat", locks);
};

/** Por qué una sección no puede empezar ni dejar de repetirse (lo fija una de sus preguntas), o `null`. */
export const repeatLockReason = (
  questionnaire: KapiQuestionnaire,
  sectionId: string,
  locks?: KapiBuilderLocks
): string | null => {
  const section = findSection(questionnaire, sectionId);
  if (section === undefined) return null;
  for (const question of questionsOf(section)) {
    const reason = isRecord(question) ? reasonOf(question.id, "repeat", locks) : null;
    if (reason !== null) return reason;
  }
  return null;
};
