import type { ReactNode, Ref } from "react";
import {
  KapiAlert,
  KapiButton,
  KapiCard,
  KapiCluster,
  KapiDescriptionList,
  KapiStack,
  KapiText,
  KapiTitle
} from "@kapiuara/ui";
import type { KapiQuestionnaireLabels } from "./labels";

/** Una sección (o un elemento de una sección repetida) tal como se revisa. */
export type ReviewSection = {
  /** Clave de React. */
  key: string;
  /** El título, ya resuelto. */
  title: string;
  /** La persona salteó este elemento. */
  notApplicable: boolean;
  /** El texto de «no corresponde» de esta sección. */
  notApplicableLabel: string;
  /** Las preguntas visibles con su respuesta escrita, un renglón por dato. */
  rows: { key: string; label: string; lines: string[] }[];
  /** Vuelve a esta sección. */
  onEdit: () => void;
};

type QuestionnaireReviewProps = {
  /** Las secciones visibles, en orden. */
  sections: ReviewSection[];
  /** Los textos del recorrido. */
  tx: KapiQuestionnaireLabels;
  /** Se está enviando: nada se puede tocar. */
  busy: boolean;
  /** El texto del aviso de envío fallido, o `null` si no hay nada que avisar. */
  failure: ReactNode;
  /** Ref al encabezado, que recibe el foco al llegar. */
  headingRef: Ref<HTMLElement>;
  /** Vuelve al último paso. */
  onPrevious: () => void;
  /** Envía. */
  onSubmit: () => void;
  /** El estado del guardado, si la app lo pasa. */
  saveStatus: ReactNode;
};

const answer = (lines: string[], tx: KapiQuestionnaireLabels): ReactNode => {
  if (lines.length === 0)
    return (
      <KapiText as="span" muted>
        {tx.noAnswer}
      </KapiText>
    );
  if (lines.length === 1)
    return (
      <KapiText as="span" keepLineBreaks break="word">
        {lines[0]}
      </KapiText>
    );
  return (
    <KapiStack density="none">
      {lines.map((line, index) => (
        <KapiText as="span" break="word" key={index}>
          {line}
        </KapiText>
      ))}
    </KapiStack>
  );
};

/** El paso de revisión: todo lo respondido, por sección, con «Editar» en cada una, y «Enviar». Interno. */
export const QuestionnaireReview = ({
  sections,
  tx,
  busy,
  failure,
  headingRef,
  onPrevious,
  onSubmit,
  saveStatus
}: QuestionnaireReviewProps) => (
  <KapiStack>
    <KapiTitle level={2} ref={headingRef} tabIndex={-1}>
      {tx.reviewTitle}
    </KapiTitle>
    <KapiText muted>{tx.reviewDescription}</KapiText>
    {sections.map((section) => (
      <KapiCard
        key={section.key}
        title={section.title}
        titleAs="h3"
        responsive
        actions={
          <KapiButton
            size="sm"
            variant="outline"
            disabled={busy}
            aria-label={tx.editSection(section.title)}
            onClick={section.onEdit}
          >
            {tx.edit}
          </KapiButton>
        }
      >
        {section.notApplicable ? (
          <KapiText muted>{section.notApplicableLabel}</KapiText>
        ) : (
          <KapiDescriptionList
            items={section.rows.map((row) => ({ label: row.label, value: answer(row.lines, tx) }))}
          />
        )}
      </KapiCard>
    ))}
    {failure !== undefined && failure !== null && failure !== false && (
      <KapiAlert tone="danger" title={tx.submitErrorTitle}>
        {failure}
      </KapiAlert>
    )}
    <KapiCluster justify="between">
      <KapiButton disabled={busy} onClick={onPrevious}>
        {tx.previous}
      </KapiButton>
      <KapiCluster>
        {saveStatus}
        <KapiButton tone="primary" loading={busy} onClick={onSubmit}>
          {tx.submit}
        </KapiButton>
      </KapiCluster>
    </KapiCluster>
  </KapiStack>
);
