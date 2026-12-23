import {
  KapiDatePicker,
  KapiGrid,
  KapiInput,
  KapiNumberInput,
  KapiSegmented,
  KapiSelect,
  KapiStack,
  KapiSwitch,
  KapiTagInput,
  KapiTextarea
} from "@kapiuara/ui";
import { KAPI_FORM_OTHER_ID, KAPI_FORM_SCALE_PRESETS } from "../model";
import type { KapiFormQuestion, KapiFormScale, KapiFormScalePreset } from "../model";
import { dateToIso, isoToDate } from "../runner/valueLogic";
import { useBuilderApi, useBuilderData } from "./builderContext";
import { listDependents } from "./conditionLogic";
import { ItemsEditor } from "./ItemsEditor";
import { updateQuestion } from "./structureLogic";
import { readText, writeText } from "./textEditLogic";
import type { KapiBuilderQuestionPatch } from "./types";
import { useTextLimit } from "./useOwnerFields";
import type { OwnerFields } from "./useOwnerFields";

/** Una parte del formulario de una pregunta: la pregunta, sus campos y cuáles se ofrecen. */
type Part<Q = KapiFormQuestion> = { question: Q; fields: OwnerFields; drawn: ReadonlySet<string> };
type Of<T extends KapiFormQuestion["type"]> = Extract<KapiFormQuestion, { type: T }>;

/** Lo que tiene su propio campo en la escala de una matriz. */
const SCALE_PARTS = ["from", "to", "fromLabel", "toLabel"];
const PRESETS = ["none", "nps", "likert5", "likert7", "semantic"] as const;
const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Los valores que se ofrecen en un extremo, con el actual aunque no sea uno de ellos. */
const ends = (values: readonly number[], current: unknown) =>
  (typeof current === "number" && !values.includes(current) ? [...values, current] : values).map((n) => ({
    value: `${n}`,
    label: `${n}`
  }));

/** Los extremos de una escala y sus textos. */
const ScaleFields = ({
  scale,
  fields,
  fixed,
  id,
  onChange,
  errorAt
}: {
  scale: KapiFormScale;
  fields: OwnerFields;
  fixed: boolean;
  id: (field: string) => string;
  onChange: (patch: Partial<KapiFormScale>, group?: string) => void;
  errorAt: (field: string) => string | undefined;
}) => {
  const { tx } = useBuilderApi();
  const { text } = useBuilderData();
  const limitHelp = useTextLimit();
  const { readOnly } = fields;
  const end = (field: "from" | "to", label: string, values: readonly number[]) => (
    <KapiSelect
      id={id(field)}
      label={label}
      options={ends(values, scale[field])}
      value={typeof scale[field] === "number" ? `${scale[field]}` : null}
      placeholder={tx.choose}
      readOnly={readOnly}
      error={errorAt(field)}
      errorAnnounce={false}
      onChange={(value) => value !== null && onChange({ [field]: Number(value) })}
    />
  );
  const label = (field: "fromLabel" | "toLabel", name: string) => (
    <KapiInput
      id={id(field)}
      label={name}
      value={readText(scale[field], text)}
      readOnly={readOnly}
      help={limitHelp("question.scaleLabel", readText(scale[field], text))}
      error={errorAt(field)}
      errorAnnounce={false}
      onChange={(event) => {
        const next = writeText(scale[field], event.target.value, text);
        onChange({ [field]: next === "" ? undefined : next }, field);
      }}
    />
  );
  return (
    <KapiGrid min="sm">
      {!fixed && end("from", tx.scaleFrom, [0, 1])}
      {!fixed && end("to", tx.scaleTo, range(2, 10))}
      {label("fromLabel", tx.scaleFromLabel)}
      {label("toLabel", tx.scaleToLabel)}
    </KapiGrid>
  );
};

const ScaleQuestion = ({ question, fields, drawn }: Part<Of<"scale">>) => {
  const { tx } = useBuilderApi();
  const { preset } = question;
  const fixed = preset !== undefined && preset in KAPI_FORM_SCALE_PRESETS;
  return (
    <KapiStack>
      {drawn.has("preset") && (
        <KapiSelect
          id={fields.idOf("preset")}
          label={tx.scalePreset}
          help={fixed ? tx.scaleFixed(question.from, question.to) : undefined}
          error={fields.errorAt("preset")}
          errorAnnounce={false}
          readOnly={fields.readOnly}
          options={PRESETS.map((value) => ({ value, label: tx.scalePresets[value] }))}
          value={preset ?? "none"}
          onChange={(value) => {
            if (value === null) return;
            const next = value === "none" ? undefined : (value as KapiFormScalePreset);
            const fixedRange = next === undefined || next === "semantic" ? {} : KAPI_FORM_SCALE_PRESETS[next];
            fields.set({ preset: next, ...fixedRange } as KapiBuilderQuestionPatch);
          }}
        />
      )}
      <ScaleFields
        scale={question}
        fields={fields}
        fixed={fixed}
        id={fields.idOf}
        errorAt={fields.errorAt}
        onChange={(patch, group) => fields.set(patch as KapiBuilderQuestionPatch, group)}
      />
    </KapiStack>
  );
};

const MatrixQuestion = ({ question, fields, drawn }: Part<Of<"matrix">>) => {
  const { tx } = useBuilderApi();
  const { offers } = useBuilderData();
  // Un borrador puede traer `null`.
  const scale = question.scale ?? undefined;
  return (
    <KapiStack>
      <ItemsEditor question={question} list="rows" />
      {(offers("matrix.scale") || scale !== undefined) && (
        <KapiSegmented
          id={fields.idOf("scale")}
          label={tx.columnsKind}
          items={[
            { id: "options", label: tx.columnsOptions },
            { id: "scale", label: tx.columnsScale }
          ]}
          value={scale === undefined ? "options" : "scale"}
          readOnly={fields.readOnly}
          error={fields.errorAt("scale", scale === undefined ? [] : SCALE_PARTS)}
          errorAnnounce={false}
          onChange={(columns) =>
            fields.set(
              columns === "scale"
                ? { scale: { from: 1, to: 5 }, options: undefined, multiple: undefined }
                : { scale: undefined, options: [] }
            )
          }
        />
      )}
      {scale !== undefined ? (
        <ScaleFields
          scale={scale}
          fields={fields}
          fixed={false}
          id={(field) => fields.idOf(`scale.${field}`)}
          errorAt={(field) => fields.partErrorAt("scale", field)}
          onChange={(patch, group) => {
            const next: Record<string, unknown> = { ...scale, ...patch };
            for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
            fields.set({ scale: next as KapiFormScale }, group && `scale.${group}`);
          }}
        />
      ) : (
        <>
          <ItemsEditor question={question} list="options" kind="column" />
          {drawn.has("multiple") && (
            <KapiSwitch label={tx.multiplePerRow} {...fields.switchProps("multiple")} />
          )}
        </>
      )}
    </KapiStack>
  );
};

/** Quita «Otro». Como cualquier opción, si hay condiciones que la miran se pregunta antes. */
const useRemoveOther = (question: KapiFormQuestion) => {
  const { tx, ask, apply } = useBuilderApi();
  const { questionnaire } = useBuilderData();
  const target = {
    kind: "option",
    questionId: question.id,
    list: "options",
    optionId: KAPI_FORM_OTHER_ID
  } as const;
  return () => {
    if (listDependents(questionnaire, target).length > 0) ask({ kind: "remove", target, name: tx.otherName });
    else apply((q) => updateQuestion(q, question.id, { other: undefined }));
  };
};

const ChoiceQuestion = ({ question, fields, drawn }: Part<Of<"single_choice"> | Of<"multiple_choice">>) => {
  const { tx } = useBuilderApi();
  const removeOther = useRemoveOther(question);
  const other = fields.switchProps("other");
  return (
    <KapiStack>
      <ItemsEditor question={question} list="options" />
      {drawn.has("other") && (
        <KapiSwitch
          label={tx.other}
          {...other}
          onChange={(event) => (event.target.checked ? other.onChange(event) : removeOther())}
        />
      )}
      {drawn.has("otherLabel") && (
        <KapiInput
          label={tx.otherLabel}
          placeholder={tx.otherName}
          {...fields.textProps("otherLabel", "question.otherLabel")}
        />
      )}
      {question.type === "multiple_choice" && (drawn.has("min") || drawn.has("max")) && (
        <KapiGrid min="sm">
          {drawn.has("min") && (
            <KapiNumberInput label={tx.minChoices} placeholder={tx.noLimit} {...fields.numberProps("min")} />
          )}
          {drawn.has("max") && (
            <KapiNumberInput label={tx.maxChoices} placeholder={tx.noLimit} {...fields.numberProps("max")} />
          )}
        </KapiGrid>
      )}
      {question.type === "single_choice" && drawn.has("presentation") && (
        <KapiSwitch
          label={tx.dropdown}
          {...fields.switchProps("presentation")}
          checked={question.presentation === "dropdown"}
          onChange={(event) => fields.set({ presentation: event.target.checked ? "dropdown" : undefined })}
        />
      )}
      {drawn.has("shuffleOptions") && (
        <KapiSwitch label={tx.shuffleOptions} {...fields.switchProps("shuffleOptions")} />
      )}
    </KapiStack>
  );
};

const DateQuestion = ({ question, fields, drawn }: Part<Of<"date">>) => {
  const { tx } = useBuilderApi();
  const field = (name: "min" | "max", label: string) =>
    drawn.has(name) && (
      <KapiDatePicker
        id={fields.idOf(name)}
        label={label}
        placeholder={tx.noLimit}
        readOnly={fields.readOnly}
        error={fields.errorAt(name)}
        errorAnnounce={false}
        value={isoToDate(question[name])}
        onChange={(date) => fields.set({ [name]: date === null ? undefined : dateToIso(date) })}
      />
    );
  return (
    <KapiGrid min="sm">
      {field("min", tx.minDate)}
      {field("max", tx.maxDate)}
    </KapiGrid>
  );
};

/** Lo propio del tipo de la pregunta. */
export const TypeFields = ({ question, fields, drawn }: Part) => {
  const { tx } = useBuilderApi();
  switch (question.type) {
    case "number":
      return (
        <KapiGrid min="sm">
          {drawn.has("min") && (
            <KapiNumberInput label={tx.min} placeholder={tx.noLimit} {...fields.numberProps("min")} />
          )}
          {drawn.has("max") && (
            <KapiNumberInput label={tx.max} placeholder={tx.noLimit} {...fields.numberProps("max")} />
          )}
        </KapiGrid>
      );
    case "date":
      return <DateQuestion question={question} fields={fields} drawn={drawn} />;
    case "single_choice":
    case "multiple_choice":
      return <ChoiceQuestion question={question} fields={fields} drawn={drawn} />;
    case "scale":
      return <ScaleQuestion question={question} fields={fields} drawn={drawn} />;
    case "matrix":
      return <MatrixQuestion question={question} fields={fields} drawn={drawn} />;
    case "ranking":
      return (
        <KapiStack>
          <ItemsEditor question={question} list="options" />
          {drawn.has("max") && (
            <KapiNumberInput label={tx.maxRanked} placeholder={tx.allRanked} {...fields.numberProps("max")} />
          )}
        </KapiStack>
      );
    case "constant_sum":
      return (
        <KapiStack>
          <ItemsEditor question={question} list="options" />
          {drawn.has("total") && <KapiNumberInput label={tx.total} {...fields.numberProps("total")} />}
        </KapiStack>
      );
    case "file":
      return (
        <KapiStack>
          <KapiGrid min="sm">
            {drawn.has("maxFiles") && (
              <KapiNumberInput
                label={tx.maxFiles}
                placeholder={tx.noLimit}
                {...fields.numberProps("maxFiles")}
              />
            )}
            {drawn.has("maxSizeMb") && (
              <KapiNumberInput
                label={tx.maxSizeMb}
                placeholder={tx.noLimit}
                {...fields.numberProps("maxSizeMb")}
              />
            )}
          </KapiGrid>
          {drawn.has("accept") && (
            <KapiTagInput
              id={fields.idOf("accept")}
              label={tx.accept}
              help={tx.acceptHelp}
              readOnly={fields.readOnly}
              error={fields.errorsAt("accept")[0]?.message}
              errorAnnounce={false}
              value={Array.isArray(question.accept) ? question.accept : []}
              onChange={(accept) => fields.set({ accept: accept.length === 0 ? undefined : accept })}
            />
          )}
        </KapiStack>
      );
    case "consent":
      return (
        <KapiTextarea
          label={tx.statement}
          autosize
          rows={3}
          {...fields.textProps("statement", "question.statement", { required: true })}
        />
      );
    default:
      return null;
  }
};
