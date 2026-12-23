import { memo } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { KapiBadge, KapiButton, KapiMenuButton } from "@kapiuara/ui";
import type { KapiMenuItem } from "@kapiuara/ui";
import type { KapiFormQuestionType } from "../model";
import { cardKey, ownerKey, useBuilderApi, useBuilderData } from "./builderContext";
import { findQuestion } from "./draftLogic";
import { QuestionEditor } from "./OwnerEditors";
import { duplicateQuestion, shiftQuestion } from "./structureLogic";
import { questionNumber } from "./summaryLogic";
import type { KapiBuilderQuestionSummary } from "./summaryLogic";
import { SummaryCard } from "./SummaryCard";
import type { KapiBuilderOwner } from "./types";

const HEADING = { 2: 3, 3: 4, 4: 5, 5: 6 } as const;

/** Las marcas de una pregunta o una sección. Lo que falta va primero: es lo que se busca. */
export const Marks = ({ toFix, marks }: { toFix: number; marks: readonly (string | false)[] }) => {
  const { tx } = useBuilderApi();
  return (
    <>
      {toFix > 0 && (
        <KapiBadge tone="warning" size="sm">
          {tx.toFix(toFix)}
        </KapiBadge>
      )}
      {marks.map(
        (mark) =>
          mark !== false && (
            <KapiBadge key={mark} size="sm">
              {mark}
            </KapiBadge>
          )
      )}
    </>
  );
};

const OpenQuestion = ({
  questionId,
  issues
}: {
  questionId: string;
  issues: KapiBuilderQuestionSummary["issues"];
}) => {
  const { questionnaire } = useBuilderData();
  const question = findQuestion(questionnaire, questionId)?.question;
  return question === undefined ? null : <QuestionEditor question={question} issues={issues} />;
};

const NO_ISSUES: KapiBuilderQuestionSummary["issues"] = [];

type QuestionCardProps = {
  sectionId: string;
  sectionName: string;
  questionId: string;
  /** Su lugar en la sección, desde 0, y cuántas hay. */
  index: number;
  total: number;
  number: number | null;
  title: string;
  type: KapiFormQuestionType;
  required: boolean;
  conditional: boolean;
  toFix: number;
  open: boolean;
  /** Lo que falta. Sólo se pasa abierta, así una tarjeta cerrada no se vuelve a dibujar. */
  issues?: KapiBuilderQuestionSummary["issues"] | undefined;
};

/** Una pregunta: su resumen con las acciones y, abierta, sus propiedades. */
export const QuestionCard = memo(function QuestionCard({
  sectionId,
  sectionName,
  questionId,
  index,
  total,
  number,
  title,
  type,
  required,
  conditional,
  toFix,
  open,
  issues = NO_ISSUES
}: QuestionCardProps) {
  const { tx, readOnly, narrow, domId, apply, toggle, ask, startPreview, sectionLevel } = useBuilderApi();
  const owner: KapiBuilderOwner = { kind: "question", questionId };
  const name = tx.questionName(number, title || tx.untitled);
  const shift = (offset: -1 | 1) =>
    apply((q) => shiftQuestion(q, questionId, offset), {
      at: owner,
      say: ({ questionnaire }) => tx.questionMoved(questionNumber(questionnaire, questionId), sectionName)
    });
  const preview: KapiMenuItem = {
    label: tx.previewHere,
    onClick: () => startPreview({ sectionId, questionId })
  };
  const moves: KapiMenuItem[] = [
    { label: tx.moveUp, disabled: index === 0, onClick: () => shift(-1) },
    { label: tx.moveDown, disabled: index === total - 1, onClick: () => shift(1) }
  ];
  const items: KapiMenuItem[] = readOnly
    ? [preview]
    : [
        ...(narrow ? moves : []),
        {
          label: tx.duplicate,
          onClick: () => apply((q, options) => duplicateQuestion(q, questionId, options), { at: owner })
        },
        { label: tx.takeToSection, onClick: () => ask({ kind: "take", questionId }) },
        preview,
        { sep: true },
        { label: tx.remove, tone: "danger", onClick: () => ask({ kind: "remove", target: owner, name }) }
      ];
  return (
    <SummaryCard
      id={domId(cardKey(owner))}
      toggleId={domId(ownerKey(owner))}
      level={HEADING[sectionLevel]}
      expanded={open}
      selected={open}
      nested
      title={name}
      kind={tx.types[type]?.name ?? type}
      marks={<Marks toFix={toFix} marks={[required && tx.required, conditional && tx.conditional]} />}
      onToggle={() => toggle(owner)}
      actions={
        <>
          {!readOnly && !narrow && (
            <>
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<ArrowUp size={18} />}
                aria-label={tx.actionOn(tx.moveUp, name)}
                disabled={index === 0}
                onClick={() => shift(-1)}
              />
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<ArrowDown size={18} />}
                aria-label={tx.actionOn(tx.moveDown, name)}
                disabled={index === total - 1}
                onClick={() => shift(1)}
              />
            </>
          )}
          {!readOnly && (
            <KapiButton
              iconOnly
              variant="ghost"
              icon={<Plus size={18} />}
              aria-label={tx.insertAfter(name)}
              title={tx.insertAfter(name)}
              onClick={() => ask({ kind: "add", sectionId, index: index + 1 })}
            />
          )}
          <KapiMenuButton
            variant="ghost"
            {...(!narrow && { label: tx.more })}
            aria-label={tx.actionOn(tx.more, name)}
            items={items}
          />
        </>
      }
    >
      {open && <OpenQuestion questionId={questionId} issues={issues} />}
    </SummaryCard>
  );
});
