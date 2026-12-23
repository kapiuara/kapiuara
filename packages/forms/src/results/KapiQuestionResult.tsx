import type { Ref } from "react";
import { KapiAlert, KapiBadge, KapiCard, KapiStack, withLabels } from "@kapiuara/ui";
import type { KapiCardTitleElement, KapiLabelsOverride } from "@kapiuara/ui";
import { DEFAULT_QUESTIONNAIRE_RESULTS_LABELS, type KapiQuestionnaireResultsLabels } from "./labels";
import { presentKinds, resultSides } from "./questionResultLogic";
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
        {sides.map(
          ({ side, label, data }) =>
            data.kind === "absent" && (
              <KapiAlert key={side} tone="neutral" role="none" title={compared ? label : undefined}>
                {data.message}
              </KapiAlert>
            )
        )}
      </KapiStack>
    </KapiCard>
  );
};
