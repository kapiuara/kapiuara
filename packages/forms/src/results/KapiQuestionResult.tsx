import type { Ref } from "react";
import { KapiAlert, KapiBadge, KapiCard, KapiCluster, KapiStack, KapiText, withLabels } from "@kapiuara/ui";
import type { KapiCardTitleElement, KapiLabelsOverride } from "@kapiuara/ui";
import { DEFAULT_QUESTIONNAIRE_RESULTS_LABELS, type KapiQuestionnaireResultsLabels } from "./labels";
import { absentMessages, presentKinds, resultSides } from "./questionResultLogic";
import { ResultBody } from "./ResultBody";
import type { KapiResultQuestion } from "./types";

export type KapiQuestionResultProps = {
  /** La pregunta con sus resultados: el total y, con un filtro, el corte. */
  question: KapiResultQuestion;
  /** El nombre del corte en la leyenda y las tablas («Norte»). Sin esto, `labels.cut`. */
  cutLabel?: string | undefined;
  /**
   * El elemento del título, para que entre en el esquema de la página.
   * @default "h3"
   */
  titleAs?: KapiCardTitleElement | undefined;
  /**
   * Cuántos textos libres se ven antes de «Mostrar más».
   * @default 5
   */
  initialTexts?: number | undefined;
  /** Textos propios; pisan a los de `DEFAULT_QUESTIONNAIRE_RESULTS_LABELS`. */
  labels?: KapiLabelsOverride<KapiQuestionnaireResultsLabels> | undefined;
  /** Ref a la tarjeta. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clase de la tarjeta. */
  className?: string | undefined;
  /** `id` de la tarjeta. */
  id?: string | undefined;
};

/**
 * Los resultados de una pregunta en una tarjeta. Con un corte, el total y el corte van en el mismo
 * gráfico para compararlos. Un lado sin detalle muestra sólo su mensaje, y no tapa al otro.
 */
export const KapiQuestionResult = ({
  question,
  cutLabel,
  titleAs = "h3",
  initialTexts = 5,
  labels,
  ref,
  className,
  id
}: KapiQuestionResultProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_RESULTS_LABELS, labels);
  const sides = resultSides(question, { total: tx.total, cut: cutLabel ?? tx.cut });
  const compared = question.cut !== null;
  const answers = sides.flatMap(({ side, label, data }) => {
    if (data.kind === "absent" || data.answers === undefined) return [];
    const text = tx.answersCount(data.answers);
    return [{ side, text: compared ? tx.sideOf(label, text) : text }];
  });
  return (
    <KapiCard
      ref={ref}
      className={className}
      id={id}
      title={question.title}
      titleAs={titleAs}
      actions={
        question.previousVersionsOnly ? (
          <KapiBadge tone="warning" wrap>
            {tx.previousVersionsOnly}
          </KapiBadge>
        ) : undefined
      }
    >
      <KapiStack>
        {answers.length > 0 && (
          <KapiCluster density="relaxed">
            {answers.map(({ side, text }) => (
              <KapiText key={side} size="sm" muted>
                {text}
              </KapiText>
            ))}
          </KapiCluster>
        )}
        {presentKinds(sides).map((kind) => (
          <ResultBody
            key={kind}
            kind={kind}
            sides={sides}
            title={question.title}
            compared={compared}
            initialTexts={initialTexts}
            tx={tx}
          />
        ))}
        {absentMessages(sides).map(({ side, label, message }) => (
          <KapiAlert key={side} tone="neutral" role="none" title={label}>
            {message}
          </KapiAlert>
        ))}
      </KapiStack>
    </KapiCard>
  );
};
