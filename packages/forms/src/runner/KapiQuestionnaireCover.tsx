import { useMemo, type Ref } from "react";
import {
  KapiButton,
  KapiCallout,
  KapiCluster,
  KapiStack,
  KapiText,
  KapiTitle,
  useKapiLocale,
  withLabels
} from "@kapiuara/ui";
import type { KapiLabelsOverride } from "@kapiuara/ui";
import { evaluateQuestionnaire } from "../evaluateLogic";
import { resolveText } from "../textLogic";
import type { KapiFormLists, KapiQuestionnaire } from "../model";
import { EMPTY_FORM_ANSWERS } from "./answersLogic";
import { DEFAULT_QUESTIONNAIRE_LABELS, type KapiQuestionnaireLabels } from "./labels";

/** Lo que la portada dice además del título: lo que el cuestionario no sabe de sí mismo. */
export type KapiQuestionnaireCoverOptions = {
  /**
   * Si las respuestas son anónimas. `true` y `false` muestran cada uno su aviso; sin valor no se
   * dice nada.
   */
  anonymous?: boolean | undefined;
  /** Cuántos minutos lleva responderlo. Sin valor no se dice. */
  estimatedMinutes?: number | undefined;
};

export type KapiQuestionnaireCoverProps = KapiQuestionnaireCoverOptions & {
  /** El cuestionario: de acá salen el título, la presentación y la cantidad de preguntas. */
  questionnaire: KapiQuestionnaire;
  /** Las listas de la app, para contar las preguntas de las secciones repetidas. */
  lists?: KapiFormLists | undefined;
  /** El idioma de los textos. Sin valor, el del `KapiLocaleProvider`, y sin él, `es`. */
  locale?: string | undefined;
  /** Se llama al tocar «Comenzar». */
  onStart: () => void;
  /** Ya hay respuestas guardadas: el botón dice «Continuar». */
  resume?: boolean | undefined;
  /** Textos propios (`start`, `resume`, `questionCount`, `estimatedTime`, `anonymousNotice`, `identifiedNotice`). */
  labels?: KapiLabelsOverride<KapiQuestionnaireLabels> | undefined;
  /** Ref al encabezado (`<h2>`), que acepta el foco: sirve para llevarlo ahí al llegar. */
  headingRef?: Ref<HTMLElement> | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clase del `<div>` raíz. */
  className?: string | undefined;
  /** `id` del `<div>` raíz. */
  id?: string | undefined;
};

/**
 * La portada de un cuestionario: título, presentación, cuántas preguntas tiene, cuánto lleva, si es
 * anónimo y «Comenzar». `KapiQuestionnaireRunner` la muestra primero; está aparte para una app que
 * la tiene en su propia ruta.
 *
 * La cantidad de preguntas es la que se ve SIN haber respondido nada: las que dependen de una
 * respuesta todavía no cuentan.
 */
export const KapiQuestionnaireCover = ({
  questionnaire,
  lists,
  locale: localeProp,
  anonymous,
  estimatedMinutes,
  onStart,
  resume = false,
  labels,
  headingRef,
  ref,
  className,
  id
}: KapiQuestionnaireCoverProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_LABELS, labels);
  const providerLocale = useKapiLocale();
  const locale = localeProp ?? providerLocale ?? "es";
  const count = useMemo(
    () => Object.keys(evaluateQuestionnaire(questionnaire, EMPTY_FORM_ANSWERS, lists).numbering).length,
    [questionnaire, lists]
  );
  const description = resolveText(questionnaire.description, locale);
  return (
    <KapiStack ref={ref} className={className} id={id}>
      <KapiTitle level={2} ref={headingRef} tabIndex={-1}>
        {resolveText(questionnaire.title, locale)}
      </KapiTitle>
      {description !== "" && <KapiText keepLineBreaks>{description}</KapiText>}
      <KapiCluster density="relaxed">
        <KapiText as="span" weight="medium">
          {tx.questionCount(count)}
        </KapiText>
        {estimatedMinutes !== undefined && (
          <KapiText as="span" weight="medium">
            {tx.estimatedTime(estimatedMinutes)}
          </KapiText>
        )}
      </KapiCluster>
      {anonymous !== undefined && (
        <KapiCallout>{anonymous ? tx.anonymousNotice : tx.identifiedNotice}</KapiCallout>
      )}
      <KapiCluster>
        <KapiButton tone="primary" onClick={onStart}>
          {resume ? tx.resume : tx.start}
        </KapiButton>
      </KapiCluster>
    </KapiStack>
  );
};
