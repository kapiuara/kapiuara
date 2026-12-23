// El resumen del cuestionario para las tarjetas y el índice. No calcula nada propio: el número lo da
// el evaluador y lo que hay que corregir, `validateQuestionnaire`.
import { evaluateQuestionnaire } from "../evaluateLogic";
import type {
  KapiFormQuestion,
  KapiFormQuestionType,
  KapiFormSchemaIssue,
  KapiFormSection,
  KapiFormText,
  KapiQuestionnaire
} from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import type { KapiFormValidateOptions } from "../schemaLogic";
import {
  conditionsOf,
  indexOfId,
  isRecord,
  isRepeated,
  parseIssuePath,
  questionsOf,
  sectionsOf
} from "./draftLogic";

/** Lo que muestra la tarjeta de una pregunta. */
export type KapiBuilderQuestionSummary = {
  /** El id de su sección. */
  sectionId: string;
  /** Su id. */
  questionId: string;
  /** Su número, con todas las preguntas a la vista, o `null` en un bloque informativo. */
  number: number | null;
  /** El título, sin resolver el idioma. */
  title: KapiFormText;
  /** El tipo. */
  type: KapiFormQuestionType;
  /** Si es obligatoria. */
  required: boolean;
  /** Si se muestra según otra respuesta. */
  conditional: boolean;
  /** Lo que hay que corregir, con la ruta desde la pregunta (`title`, `options[0].label`). */
  issues: KapiFormSchemaIssue[];
};

/** Lo que muestra el índice de una sección. */
export type KapiBuilderSectionSummary = {
  /** Su id. */
  sectionId: string;
  /** El título, sin resolver el idioma. */
  title: KapiFormText;
  /** Si se repite por una lista. */
  repeated: boolean;
  /** Si se muestra según otra respuesta. */
  conditional: boolean;
  /** Lo que hay que corregir en la sección misma, con la ruta desde ella. */
  issues: KapiFormSchemaIssue[];
  /** Cuánto hay que corregir en total, contando sus preguntas. */
  issueCount: number;
  /** Sus preguntas, en orden. */
  questions: KapiBuilderQuestionSummary[];
};

/** El resumen de todo el cuestionario. */
export type KapiBuilderSummary = {
  /** Lo que hay que corregir y no es de ninguna sección. */
  issues: KapiFormSchemaIssue[];
  /** Cuánto hay que corregir en total. */
  issueCount: number;
  /** Las secciones, en orden. */
  sections: KapiBuilderSectionSummary[];
};

/**
 * El número de cada pregunta, por posición (`sección.pregunta`). Lo da el evaluador sobre el mismo
 * cuestionario sin reglas ni repeticiones, así se ve todo; los ids son las posiciones, para que uno
 * repetido o ausente en un borrador no confunda los números.
 */
const numberByPosition = (questionnaire: KapiQuestionnaire): Record<string, number> => {
  const sections = sectionsOf(questionnaire).map((section, i): KapiFormSection => {
    const questions = questionsOf(section).flatMap((question, j) =>
      isRecord(question) ? [{ id: `${i}.${j}`, type: question.type, title: "" } as KapiFormQuestion] : []
    );
    return { id: `${i}`, title: "", questions };
  });
  return evaluateQuestionnaire({ schemaVersion: 1, title: "", sections }, { answers: {} }).numbering;
};

/** El resumen de cada sección y cada pregunta. Con `draft: true`, los problemas son sólo los de un borrador. */
export const summarizeQuestionnaire = (
  questionnaire: KapiQuestionnaire,
  options: KapiFormValidateOptions = {}
): KapiBuilderSummary => {
  const numbers = numberByPosition(questionnaire);
  const all = validateQuestionnaire(questionnaire, options);
  const own: KapiFormSchemaIssue[] = [];
  const byPlace = new Map<string, KapiFormSchemaIssue[]>();
  for (const issue of all) {
    const place = parseIssuePath(issue.path);
    const section = place === null ? undefined : sectionsOf(questionnaire)[place.section];
    if (place === null || section === undefined || !isRecord(section)) {
      own.push(issue);
      continue;
    }
    // Una entrada que no es una pregunta no tiene tarjeta: su problema es de la sección.
    const inQuestion = place.question !== null && isRecord(questionsOf(section)[place.question]);
    const key = inQuestion ? `${place.section}.${place.question}` : `${place.section}`;
    const path =
      place.question !== null && !inQuestion ? `questions[${place.question}]${place.rest}` : place.rest;
    byPlace.set(key, [...(byPlace.get(key) ?? []), { path, code: issue.code }]);
  }

  const sections = sectionsOf(questionnaire).flatMap((section, i): KapiBuilderSectionSummary[] => {
    if (!isRecord(section)) return [];
    const issues = byPlace.get(`${i}`) ?? [];
    const questions = questionsOf(section).flatMap((question, j): KapiBuilderQuestionSummary[] =>
      isRecord(question)
        ? [
            {
              sectionId: section.id,
              questionId: question.id,
              number: numbers[`${i}.${j}`] ?? null,
              title: question.title ?? "",
              type: question.type,
              required: question.required === true,
              conditional: conditionsOf(question.visibleIf).length > 0,
              issues: byPlace.get(`${i}.${j}`) ?? []
            }
          ]
        : []
    );
    return [
      {
        sectionId: section.id,
        title: section.title ?? "",
        repeated: isRepeated(section),
        conditional: conditionsOf(section.visibleIf).length > 0,
        issues,
        issueCount: questions.reduce((sum, question) => sum + question.issues.length, issues.length),
        questions
      }
    ];
  });
  return { issues: own, issueCount: all.length, sections };
};

/** El número de una pregunta, o `null` si no lleva o no está. */
export const questionNumber = (questionnaire: KapiQuestionnaire, questionId: string): number | null => {
  const numbers = numberByPosition(questionnaire);
  for (const [i, section] of sectionsOf(questionnaire).entries()) {
    const j = indexOfId(questionsOf(section), questionId);
    if (j !== -1) return numbers[`${i}.${j}`] ?? null;
  }
  return null;
};
