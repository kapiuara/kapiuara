// El formulario de una pregunta y el de una sección: lo que se ve al abrirlas.
import type { ReactNode } from "react";
import {
  KapiAlert,
  KapiBox,
  KapiButton,
  KapiCluster,
  KapiGrid,
  KapiInput,
  KapiSelect,
  KapiStack,
  KapiSwitch,
  KapiText,
  KapiTextarea
} from "@kapiuara/ui";
import type { KapiFormQuestion, KapiFormQuestionType, KapiFormRepeat, KapiFormSection } from "../model";
import { isErrorOf, issueField } from "./builderErrorsLogic";
import { ownerKey, useBuilderApi, useBuilderData } from "./builderContext";
import { ConditionsEditor } from "./ConditionsEditor";
import { findQuestion, findSection } from "./draftLogic";
import { repeatLockReason, typeLockReason } from "./lockLogic";
import { drawnQuestionFields, drawnSectionFields } from "./propertiesLogic";
import type { KapiBuilderQuestionSummary, KapiBuilderSectionSummary } from "./summaryLogic";
import { readText, writeText } from "./textEditLogic";
import { TypeFields } from "./TypeFields";
import type { KapiBuilderOwner } from "./types";
import { changeQuestionType } from "./typeLogic";
import { useOwnerFields } from "./useOwnerFields";

type Issues = KapiBuilderQuestionSummary["issues"] | KapiBuilderSectionSummary["issues"];

/** Lo común de los dos: arriba, los errores sin campo a la vista; abajo, lo que falta y cómo cerrar. */
const EditorFrame = ({
  owner,
  drawn,
  issues,
  children
}: {
  owner: KapiBuilderOwner;
  drawn: ReadonlySet<string>;
  issues: Issues;
  children: ReactNode;
}) => {
  const { tx, domId, toggle, startPreview } = useBuilderApi();
  const { errors, questionnaire } = useBuilderData();
  const loose = errors.filter((error) => isErrorOf(error, owner) && !drawn.has(error.field));
  const texts = [
    ...new Set(
      issues.map(({ code, path }) => {
        const { field, index } = issueField(path);
        return tx.issue(code, { field, position: index === null ? null : index + 1 });
      })
    )
  ];
  const sectionId =
    owner.kind === "section" ? owner.sectionId : findQuestion(questionnaire, owner.questionId)?.section.id;
  return (
    <KapiStack>
      {loose.length > 0 && (
        <KapiAlert tone="danger" role="none" id={domId(ownerKey(owner, "alert"))} tabIndex={-1}>
          {loose.map((error, i) => (
            <KapiText key={i}>{error.message}</KapiText>
          ))}
        </KapiAlert>
      )}
      {children}
      {texts.length > 0 && (
        <KapiStack density="compact">
          <KapiText size="sm" weight="semibold" aria-hidden>
            {tx.issuesTitle}
          </KapiText>
          <KapiStack role="list" density="compact" aria-label={tx.issuesTitle}>
            {texts.map((text) => (
              <KapiBox role="listitem" key={text}>
                <KapiText size="sm" muted>
                  {text}
                </KapiText>
              </KapiBox>
            ))}
          </KapiStack>
        </KapiStack>
      )}
      <KapiCluster justify="between">
        {sectionId === undefined ? (
          <span />
        ) : (
          <KapiButton
            variant="ghost"
            onClick={() =>
              startPreview({ sectionId, ...(owner.kind === "question" && { questionId: owner.questionId }) })
            }
          >
            {tx.previewHere}
          </KapiButton>
        )}
        <KapiButton variant="outline" onClick={() => toggle(owner)}>
          {tx.close}
        </KapiButton>
      </KapiCluster>
    </KapiStack>
  );
};

/** Un título: crece con el texto y no admite saltos de línea. */
const TitleField = ({
  label,
  props
}: {
  label: string;
  props: ReturnType<ReturnType<typeof useOwnerFields>["textProps"]>;
}) => (
  <KapiTextarea
    label={label}
    autosize
    rows={1}
    {...props}
    onKeyDown={(event) => {
      if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault();
    }}
    onChange={(event) =>
      props.onChange({ target: { value: event.target.value.replace(/\s*[\r\n]+\s*/g, " ") } })
    }
  />
);

export const QuestionEditor = ({ question, issues }: { question: KapiFormQuestion; issues: Issues }) => {
  const { tx, apply } = useBuilderApi();
  const { types, offers, locks } = useBuilderData();
  const owner: KapiBuilderOwner = { kind: "question", questionId: question.id };
  const fields = useOwnerFields(owner, question);
  const drawn = drawnQuestionFields(question, offers);
  const locked = typeLockReason(question.id, locks);
  const offered = types.includes(question.type) ? types : [...types, question.type];
  return (
    <EditorFrame owner={owner} drawn={drawn} issues={issues}>
      <TitleField label={tx.title} props={fields.textProps("title", { required: true })} />
      {drawn.has("help") && <KapiTextarea label={tx.help} autosize rows={1} {...fields.textProps("help")} />}
      <KapiGrid min="sm">
        <KapiSelect
          id={fields.idOf("type")}
          label={tx.type}
          searchable={offered.length > 8}
          options={offered.map((type) => ({ value: type, label: tx.types[type]?.name ?? type }))}
          value={question.type}
          disabled={locked !== null}
          readOnly={fields.readOnly}
          help={locked ?? undefined}
          error={fields.errorAt("type")}
          errorAnnounce={false}
          onChange={(type) =>
            type !== null &&
            apply((q, options) => changeQuestionType(q, question.id, type as KapiFormQuestionType, options), {
              at: owner
            })
          }
        />
      </KapiGrid>
      <TypeFields question={question} fields={fields} drawn={drawn} />
      {drawn.has("required") && <KapiSwitch label={tx.required} {...fields.switchProps("required")} />}
      {drawn.has("visibleIf") && <ConditionsEditor owner={owner} rule={question.visibleIf} />}
    </EditorFrame>
  );
};

const RepeatFields = ({ section, owner }: { section: KapiFormSection; owner: KapiBuilderOwner }) => {
  const { tx } = useBuilderApi();
  const { questionnaire, lists, locks, text } = useBuilderData();
  const fields = useOwnerFields(owner, section);
  const repeat = section.repeatFor ?? undefined;
  const reason = repeat === undefined ? repeatLockReason(questionnaire, section.id, locks) : null;
  const patch = (change: Partial<KapiFormRepeat>, group?: string) => {
    const next: Record<string, unknown> = { list: "", ...repeat, ...change };
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    fields.set({ repeatFor: next as KapiFormRepeat }, group);
  };
  const options = lists.map(({ name, label }) => ({ value: name, label }));
  if (repeat?.list && !options.some(({ value }) => value === repeat.list))
    options.push({ value: repeat.list, label: repeat.list });
  const error = fields.errorAt("repeatFor");
  return (
    <KapiStack>
      <KapiSwitch
        id={fields.idOf(repeat === undefined ? "repeatFor" : "repeatFor.switch")}
        label={tx.repeat}
        checked={repeat !== undefined}
        disabled={fields.readOnly || reason !== null}
        help={reason ?? (repeat === undefined ? error : undefined)}
        invalid={repeat === undefined && error !== undefined}
        onChange={(event) =>
          event.target.checked ? patch({ list: lists[0]?.name ?? "" }) : fields.set({ repeatFor: undefined })
        }
      />
      {repeat !== undefined && (
        <>
          <KapiSelect
            id={fields.idOf("repeatFor")}
            label={tx.repeatList}
            help={tx.repeatHelp}
            placeholder={tx.choose}
            options={options}
            value={repeat.list || null}
            readOnly={fields.readOnly}
            error={error}
            errorAnnounce={false}
            onChange={(list) => list !== null && patch({ list })}
          />
          <KapiSwitch
            label={tx.allowNotApplicable}
            checked={repeat.allowNotApplicable === true}
            disabled={fields.readOnly}
            onChange={(event) => patch({ allowNotApplicable: event.target.checked || undefined })}
          />
          {repeat.allowNotApplicable === true && (
            <KapiInput
              label={tx.notApplicableLabel}
              value={readText(repeat.notApplicableLabel, text)}
              readOnly={fields.readOnly}
              onChange={(event) => {
                const next = writeText(repeat.notApplicableLabel, event.target.value, text);
                patch({ notApplicableLabel: next === "" ? undefined : next }, "notApplicableLabel");
              }}
            />
          )}
        </>
      )}
    </KapiStack>
  );
};

export const SectionEditor = ({ sectionId, issues }: { sectionId: string; issues: Issues }) => {
  const { tx } = useBuilderApi();
  const { questionnaire, offers, lists } = useBuilderData();
  const section = findSection(questionnaire, sectionId);
  return section === undefined ? null : (
    <SectionForm
      section={section}
      issues={issues}
      drawn={drawnSectionFields(section, offers, lists.length > 0)}
      tx={tx}
    />
  );
};

const SectionForm = ({
  section,
  issues,
  drawn,
  tx
}: {
  section: KapiFormSection;
  issues: Issues;
  drawn: ReadonlySet<string>;
  tx: ReturnType<typeof useBuilderApi>["tx"];
}) => {
  const owner: KapiBuilderOwner = { kind: "section", sectionId: section.id };
  const fields = useOwnerFields(owner, section);
  return (
    <KapiBox>
      <EditorFrame owner={owner} drawn={drawn} issues={issues}>
        <TitleField label={tx.sectionTitle} props={fields.textProps("title", { required: true })} />
        {drawn.has("description") && (
          <KapiTextarea
            label={tx.sectionDescription}
            autosize
            rows={2}
            {...fields.textProps("description")}
          />
        )}
        {drawn.has("repeatFor") && <RepeatFields section={section} owner={owner} />}
        {drawn.has("shuffleQuestions") && (
          <KapiSwitch label={tx.shuffleQuestions} {...fields.switchProps("shuffleQuestions")} />
        )}
        {drawn.has("visibleIf") && <ConditionsEditor owner={owner} rule={section.visibleIf} />}
      </EditorFrame>
    </KapiBox>
  );
};
