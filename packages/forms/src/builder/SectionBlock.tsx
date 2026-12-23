import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { KapiButton, KapiBox, KapiCluster, KapiMenuButton, KapiStack, KapiText } from "@kapiuara/ui";
import type { KapiMenuItem } from "@kapiuara/ui";
import { countToFix, isErrorOf } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { cardKey, ownerKey, useBuilderApi } from "./builderContext";
import { SectionEditor } from "./OwnerEditors";
import { Marks, QuestionCard } from "./QuestionCard";
import { addSection, duplicateSection, shiftSection } from "./structureLogic";
import type { KapiBuilderSectionSummary } from "./summaryLogic";
import { readText } from "./textEditLogic";
import { SummaryCard } from "./SummaryCard";
import type { TextLocale } from "./textEditLogic";
import type { KapiBuilderOwner } from "./types";

type SectionBlockProps = {
  section: KapiBuilderSectionSummary;
  index: number;
  total: number;
  folded: boolean;
  text: TextLocale;
  /** La clave de lo que está abierto (`ownerKey`), o `null`. */
  openKey: string | null;
  errors: readonly KapiQuestionnaireBuilderError[];
  /** La tarjeta va dentro de otra (un panel del armador o una tarjeta de la app). */
  nested: boolean;
};

/** Una sección en su tarjeta: el encabezado con las acciones, sus propiedades y sus preguntas. */
export const SectionBlock = ({
  section,
  index,
  total,
  folded,
  text,
  openKey,
  errors,
  nested
}: SectionBlockProps) => {
  const { tx, readOnly, narrow, domId, apply, fold, toggle, ask, startPreview, sectionLevel } =
    useBuilderApi();
  const { sectionId, questions } = section;
  const owner: KapiBuilderOwner = { kind: "section", sectionId };
  const title = readText(section.title, text) || tx.untitled;
  const name = tx.sectionName(index + 1, title);
  const edit = readOnly ? tx.viewSection : tx.editSection;
  const editing = openKey === ownerKey(owner);
  const errorsOf = (of: KapiBuilderOwner) => errors.filter((error) => isErrorOf(error, of));
  const fixes = questions.map((question) =>
    countToFix(question.issues, errorsOf({ kind: "question", questionId: question.questionId }))
  );
  const own = countToFix(section.issues, errorsOf(owner));
  // Desplegada, cada pregunta muestra lo suyo; plegada, el encabezado cuenta todo.
  const toFix = folded ? fixes.reduce((sum, n) => sum + n, own) : own;
  const shift = (offset: -1 | 1) =>
    apply((q) => shiftSection(q, sectionId, offset), {
      at: owner,
      say: () => tx.sectionMoved(index + 1 + offset, total)
    });
  const preview: KapiMenuItem = { label: tx.previewHere, onClick: () => startPreview({ sectionId }) };
  const moves: KapiMenuItem[] = [
    { label: tx.moveUp, disabled: index === 0, onClick: () => shift(-1) },
    { label: tx.moveDown, disabled: index === total - 1, onClick: () => shift(1) },
    { label: tx.editSection, onClick: () => toggle(owner) }
  ];
  const items: KapiMenuItem[] = readOnly
    ? [preview]
    : [
        ...(narrow ? moves : []),
        {
          label: tx.duplicate,
          onClick: () => apply((q, options) => duplicateSection(q, sectionId, options), { at: owner })
        },
        {
          label: tx.addSectionBelow,
          onClick: () => apply((q, options) => addSection(q, { index: index + 1 }, options), { at: owner })
        },
        preview,
        { sep: true },
        { label: tx.remove, tone: "danger", onClick: () => ask({ kind: "remove", target: owner, name }) }
      ];
  const insertAt = (at: number) => () => ask({ kind: "add", sectionId, index: at });
  return (
    <KapiBox as="section" aria-labelledby={domId(ownerKey(owner))}>
      <SummaryCard
        id={domId(cardKey(owner))}
        toggleId={domId(ownerKey(owner))}
        level={sectionLevel}
        expanded={!folded}
        selected={editing}
        nested={nested}
        title={
          <>
            {folded ? (
              <ChevronRight size={12} strokeWidth={3} aria-hidden />
            ) : (
              <ChevronDown size={12} strokeWidth={3} aria-hidden />
            )}{" "}
            {name}
          </>
        }
        kind={tx.questionCount(questions.length)}
        marks={
          <Marks
            toFix={toFix}
            marks={[section.repeated && tx.repeated, section.conditional && tx.conditional]}
          />
        }
        onToggle={() => fold(sectionId)}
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
            {(!narrow || readOnly) && (
              <KapiButton
                variant="ghost"
                aria-expanded={editing}
                aria-label={tx.actionOn(edit, name)}
                onClick={() => toggle(owner)}
              >
                {edit}
              </KapiButton>
            )}
            {!readOnly && !folded && questions.length > 0 && (
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<Plus size={18} />}
                aria-label={tx.insertFirst(title)}
                title={tx.insertFirst(title)}
                onClick={insertAt(0)}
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
        below={
          !folded && (
            <KapiBox padX="md" padBottom="md">
              <KapiStack density="compact">
                {questions.length === 0 ? (
                  <KapiText size="sm" muted>
                    {tx.emptySection}
                  </KapiText>
                ) : (
                  <KapiStack role="list" density="compact" aria-label={name}>
                    {questions.map((question, i) => {
                      const open =
                        openKey === ownerKey({ kind: "question", questionId: question.questionId }) &&
                        questions.findIndex((other) => other.questionId === question.questionId) === i;
                      return (
                        <KapiBox role="listitem" key={question.questionId || `#${i}`}>
                          <QuestionCard
                            sectionId={sectionId}
                            sectionName={title}
                            questionId={question.questionId}
                            index={i}
                            total={questions.length}
                            number={question.number}
                            title={readText(question.title, text)}
                            type={question.type}
                            required={question.required}
                            conditional={question.conditional}
                            toFix={fixes[i]!}
                            open={open}
                            issues={open ? question.issues : undefined}
                          />
                        </KapiBox>
                      );
                    })}
                  </KapiStack>
                )}
                {!readOnly && (
                  <KapiCluster>
                    <KapiButton
                      variant="outline"
                      aria-label={tx.actionOn(tx.addQuestion, title)}
                      onClick={insertAt(questions.length)}
                    >
                      {tx.addQuestion}
                    </KapiButton>
                  </KapiCluster>
                )}
              </KapiStack>
            </KapiBox>
          )
        }
      >
        {editing && <SectionEditor sectionId={sectionId} issues={section.issues} />}
      </SummaryCard>
    </KapiBox>
  );
};
