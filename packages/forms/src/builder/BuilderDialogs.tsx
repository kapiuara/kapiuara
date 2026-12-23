import { useEffect, useRef } from "react";
import { KapiActionList, KapiConfirm, KapiModal } from "@kapiuara/ui";
import type { KapiActionListProps } from "@kapiuara/ui";
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormQuestionType } from "../model";
import { useBuilderApi, useBuilderData } from "./builderContext";
import type { BuilderDialog } from "./builderContext";
import { listDependents } from "./conditionLogic";
import { itemsOf } from "./dependentsLogic";
import { findQuestion, findSection, indexOfId, questionsOf, sectionsOf } from "./draftLogic";
import { moveLockReason } from "./lockLogic";
import { removeOption } from "./optionsLogic";
import { addQuestion, moveQuestion, removeQuestion, removeSection, updateQuestion } from "./structureLogic";
import { questionNumber } from "./summaryLogic";
import { readText } from "./textEditLogic";

const SEARCH_FROM = 8;

/** Una lista para elegir, con el foco en su buscador (o en lo primero que se puede elegir). */
const PickList = (props: KapiActionListProps) => {
  const { narrow } = useBuilderApi();
  const list = useRef<HTMLDivElement>(null);
  // Corre después de que el diálogo se abre y pone el foco en su botón de cerrar.
  useEffect(() => {
    // En un teléfono el buscador abriría el teclado encima de la lista.
    const search = narrow ? null : list.current?.querySelector<HTMLElement>("input");
    (search ?? list.current?.querySelector<HTMLElement>("button:enabled"))?.focus();
    // Sólo al abrirse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <KapiActionList {...props} ref={list} />;
};

/** Lo que el armador pregunta: el tipo de una pregunta nueva, adónde llevarla, y si quitar algo. */
export const BuilderDialogs = ({ dialog }: { dialog: BuilderDialog | null }) => {
  const { tx, apply, ask } = useBuilderApi();
  const { questionnaire, types, locks, text } = useBuilderData();
  if (dialog === null) return null;
  const close = () => ask(null);

  if (dialog.kind === "remove") {
    const { target, name } = dialog;
    const section = target.kind === "section" ? findSection(questionnaire, target.sectionId) : undefined;
    const conditions = listDependents(questionnaire, target).length;
    const looked =
      target.kind === "option" ? findQuestion(questionnaire, target.questionId)?.question : undefined;
    // «Otro» no está en la lista de opciones: es un interruptor de la pregunta.
    const isOther =
      target.kind === "option" &&
      target.optionId === KAPI_FORM_OTHER_ID &&
      looked !== undefined &&
      indexOfId(itemsOf(looked, target.list), target.optionId) === -1;
    return (
      <KapiConfirm
        open
        tone="danger"
        title={tx.removeTitle(name)}
        message={tx.removeMessage(section === undefined ? 0 : questionsOf(section).length, conditions)}
        confirmLabel={tx.remove}
        cancelLabel={tx.cancel}
        onClose={close}
        onConfirm={() => {
          close();
          apply(
            (q) => {
              if (target.kind === "section") return removeSection(q, target.sectionId);
              if (target.kind === "question") return removeQuestion(q, target.questionId);
              return isOther
                ? updateQuestion(q, target.questionId, { other: undefined })
                : removeOption(q, target, target.optionId);
            },
            { at: target, say: ({ removedConditions }) => tx.removed(name, removedConditions) }
          );
        }}
      />
    );
  }

  if (dialog.kind === "add")
    return (
      <KapiModal open title={tx.chooseType} onClose={close}>
        <PickList
          searchable={types.length > SEARCH_FROM}
          items={types.map((type) => ({
            id: type,
            title: tx.types[type].name,
            description: tx.types[type].description
          }))}
          onSelect={(type) => {
            close();
            apply((q, options) =>
              addQuestion(
                q,
                { sectionId: dialog.sectionId, type: type as KapiFormQuestionType, index: dialog.index },
                options
              )
            );
          }}
        />
      </KapiModal>
    );

  const { questionId } = dialog;
  const from = findQuestion(questionnaire, questionId)?.section.id;
  const sections = sectionsOf(questionnaire).filter((section) => section.id !== from);
  return (
    <KapiModal open title={tx.chooseSection} onClose={close}>
      <PickList
        searchable={sections.length > SEARCH_FROM}
        items={sections.map((section) => {
          const reason = moveLockReason(questionnaire, questionId, section.id, locks);
          return {
            id: section.id,
            title: readText(section.title, text) || tx.untitled,
            description: reason ?? tx.questionCount(questionsOf(section).length),
            disabled: reason !== null
          };
        })}
        onSelect={(sectionId) => {
          close();
          const section = findSection(questionnaire, sectionId);
          const name = readText(section?.title, text) || tx.untitled;
          apply((q, options) => moveQuestion(q, questionId, { sectionId }, options), {
            at: { kind: "question", questionId },
            say: ({ questionnaire: next }) => tx.questionMoved(questionNumber(next, questionId), name)
          });
        }}
      />
    </KapiModal>
  );
};
