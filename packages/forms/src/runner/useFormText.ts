import { useCallback } from "react";
import { pipeText, resolveText } from "../textLogic";
import type { KapiFormAnswers, KapiFormListElement, KapiFormText, KapiQuestionnaire } from "../model";
import type { KapiQuestionnaireLabels } from "./labels";

/** Resuelve un texto del cuestionario: idioma y plantillas. Con `at`, dentro de un elemento de una sección repetida. */
export type FormTextResolver = (
  text: KapiFormText | undefined,
  at?: { sectionId: string; element: KapiFormListElement | undefined }
) => string;

/**
 * El resolvedor de textos del recorrido: elige el idioma y completa las plantillas con las
 * respuestas LIMPIAS, así una respuesta oculta o inválida nunca aparece en un título.
 */
export const useFormText = (
  questionnaire: KapiQuestionnaire,
  cleaned: KapiFormAnswers,
  locale: string,
  tx: Pick<KapiQuestionnaireLabels, "yes" | "no">
): FormTextResolver =>
  useCallback(
    (text, at) =>
      pipeText(resolveText(text, locale), cleaned, questionnaire, {
        locale,
        yesLabel: tx.yes,
        noLabel: tx.no,
        ...(at?.element !== undefined && { sectionId: at.sectionId, element: at.element })
      }),
    [questionnaire, cleaned, locale, tx.yes, tx.no]
  );
