import { useEffect, useMemo, useRef, useState } from "react";
import { KapiAlert, KapiButton, KapiCluster, KapiSelect, KapiStack, KapiText, KapiTitle } from "@kapiuara/ui";
import type { KapiFormLists } from "../model";
import { KapiQuestionnaireRunner } from "../runner/KapiQuestionnaireRunner";
import type { KapiQuestionnaireUpload } from "../runner/questions/types";
import { useBuilderApi, useBuilderData } from "./builderContext";
import type { KapiBuilderPreviewOptions } from "./builderProps";
import { questionsOf, sectionsOf } from "./draftLogic";
import { planPreview, previewable, previewLists, withoutRequired } from "./previewLogic";
import type { PreviewStart } from "./previewLogic";
import { readText } from "./textEditLogic";

/** «Sube» un archivo sin mandarlo a ningún lado. */
const pretendUpload: KapiQuestionnaireUpload = (file) =>
  Promise.resolve({ id: `${file.name}-${file.size}`, name: file.name, size: file.size });

type Walk = { turn: number; start: PreviewStart | null };

/**
 * Un recorrido de prueba. Un paso pedido desde afuera no puede pasar de uno sin completar: se monta
 * en su lugar con nada obligatorio, y enseguida se pone el cuestionario de verdad, que lo exige.
 */
const TestWalk = ({
  start,
  options,
  onDone
}: {
  start: PreviewStart | null;
  options: KapiBuilderPreviewOptions;
  onDone: () => void;
}) => {
  const { tx } = useBuilderApi();
  const data = useBuilderData();
  const { mode = "section" } = options;
  const [{ real, relaxed, lists, plan }] = useState(() => {
    const questionnaire = previewable(data.questionnaire);
    const given: KapiFormLists = Object.fromEntries(
      data.lists.flatMap(({ name, elements }) => (elements === undefined ? [] : [[name, [...elements]]]))
    );
    const filled = previewLists(questionnaire, given, tx.previewExample);
    return {
      real: questionnaire,
      relaxed: withoutRequired(questionnaire),
      lists: filled,
      plan: planPreview(questionnaire, filled, start, mode)
    };
  });
  const [placed, setPlaced] = useState(false);
  useEffect(() => setPlaced(true), []);
  const { answers, repeated } = plan.answers;
  const answered = Object.keys({ ...answers, ...repeated }).length > 0;
  return (
    <KapiStack>
      {!plan.reached && <KapiAlert tone="warning">{tx.previewUnreachable}</KapiAlert>}
      {plan.reached && answered && <KapiAlert tone="info">{tx.previewAnswered}</KapiAlert>}
      <KapiQuestionnaireRunner
        {...options}
        questionnaire={placed ? real : relaxed}
        lists={lists}
        locale={data.text.locale}
        defaultValue={plan.answers}
        {...(start !== null && plan.reached && { defaultStep: plan.step })}
        onUpload={pretendUpload}
        onSubmit={onDone}
      />
    </KapiStack>
  );
};

/** La vista previa: el recorrido del paquete, sin guardar nada. */
export const BuilderPreview = ({
  start,
  options = {},
  toFix,
  onExit
}: {
  start: PreviewStart | null;
  options?: KapiBuilderPreviewOptions | undefined;
  toFix: number;
  onExit: () => void;
}) => {
  const { tx, sectionLevel } = useBuilderApi();
  const { questionnaire, text } = useBuilderData();
  const [walk, setWalk] = useState<Walk>({ turn: 0, start });
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const usable = useMemo(() => previewable(questionnaire), [questionnaire]);
  const from = (next: PreviewStart | null) => {
    setDone(false);
    setWalk(({ turn }) => ({ turn: turn + 1, start: next }));
  };
  const places = sectionsOf(usable).map((section, i) => ({
    value: `${i}`,
    label: tx.sectionName(i + 1, readText(section.title, text) || tx.untitled),
    id: section.id
  }));
  const current = places.find(({ id }) => id === walk.start?.sectionId)?.value ?? "";
  const nothing = sectionsOf(usable).every((section) => questionsOf(section).length === 0);
  return (
    <KapiStack>
      <KapiCluster justify="between">
        <KapiTitle ref={heading} level={sectionLevel} size="xl" tabIndex={-1}>
          {tx.previewTitle}
        </KapiTitle>
        <KapiButton variant="outline" onClick={onExit}>
          {tx.backToEdit}
        </KapiButton>
      </KapiCluster>
      <KapiText muted>{tx.previewNotice}</KapiText>
      {toFix > 0 && !nothing && <KapiText muted>{tx.previewIncomplete}</KapiText>}
      {nothing ? (
        <KapiAlert tone="info">{tx.previewEmpty}</KapiAlert>
      ) : (
        <>
          <KapiCluster align="end">
            <KapiSelect
              label={tx.previewFrom}
              options={[{ value: "", label: tx.previewFromStart }, ...places]}
              searchable={places.length > 8}
              value={current}
              onChange={(value) => {
                const place = places.find((option) => option.value === value);
                from(place === undefined ? null : { sectionId: place.id });
              }}
            />
            <KapiButton variant="ghost" onClick={() => from(walk.start)}>
              {tx.previewRestart}
            </KapiButton>
          </KapiCluster>
          {done ? (
            <KapiAlert tone="success" title={tx.previewDoneTitle}>
              {tx.previewDoneDescription}
            </KapiAlert>
          ) : (
            <TestWalk key={walk.turn} start={walk.start} options={options} onDone={() => setDone(true)} />
          )}
        </>
      )}
    </KapiStack>
  );
};
