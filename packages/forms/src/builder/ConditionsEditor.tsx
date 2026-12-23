import {
  KapiButton,
  KapiCard,
  KapiCheckbox,
  KapiCluster,
  KapiDatePicker,
  KapiFieldset,
  KapiGrid,
  KapiInput,
  KapiNumberInput,
  KapiSegmented,
  KapiSelect,
  KapiStack,
  KapiText
} from "@kapiuara/ui";
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormCondition, KapiFormQuestion, KapiFormRule } from "../model";
import { dateToIso, isoToDate } from "../runner/valueLogic";
import { ownerKey, useBuilderApi, useBuilderData } from "./builderContext";
import {
  addCondition,
  conditionValueKind,
  listConditionOperators,
  listConditionProblems,
  listConditionQuestions,
  removeCondition,
  setConditionCombine,
  updateCondition
} from "./conditionLogic";
import { conditionsOf, findQuestion, isRecord } from "./draftLogic";
import { summarizeQuestionnaire } from "./summaryLogic";
import { readText } from "./textEditLogic";
import { updateQuestion, updateSection } from "./structureLogic";
import type { KapiBuilderOwner } from "./types";
import { useTextLimit } from "./useOwnerFields";

const choice = (options: readonly { value: string; label: string }[], value: string | undefined) =>
  value === undefined || value === "" || options.some((option) => option.value === value)
    ? options
    : [...options, { value, label: value }];

/** El control del valor, según con qué se compara. */
const ValueField = ({
  id,
  question,
  condition,
  error,
  onChange
}: {
  id: string;
  question: KapiFormQuestion;
  condition: KapiFormCondition;
  error: string | undefined;
  onChange: (value: string | undefined, typing?: boolean) => void;
}) => {
  const { tx, readOnly } = useBuilderApi();
  const { text } = useBuilderData();
  const limitHelp = useTextLimit();
  const kind = conditionValueKind(question.type, condition.operator);
  const value = typeof condition.value === "string" ? condition.value : undefined;
  const field = { id, label: tx.conditionValue, readOnly, error, errorAnnounce: false };
  if (kind === "none") return null;
  if (kind === "text")
    return (
      <KapiInput
        {...field}
        value={value ?? ""}
        help={limitHelp("condition.value", value ?? "")}
        onChange={(event) => onChange(event.target.value || undefined, true)}
      />
    );
  if (kind === "date")
    return (
      <KapiDatePicker
        {...field}
        value={isoToDate(value)}
        onChange={(date) => onChange(date === null ? undefined : dateToIso(date))}
      />
    );
  if (kind === "number" && question.type !== "scale") {
    const number = value === undefined || value.trim() === "" ? NaN : Number(value);
    return (
      <KapiNumberInput
        {...field}
        align="start"
        decimals="auto"
        value={Number.isFinite(number) ? number : null}
        onChange={(next) => onChange(next === null ? undefined : String(next), true)}
      />
    );
  }
  let options: { value: string; label: string }[] = [];
  if (kind === "yes_no")
    options = [
      { value: "yes", label: tx.yes },
      { value: "no", label: tx.no }
    ];
  else if (question.type === "scale") {
    const { from, to } = question;
    const steps =
      Number.isInteger(from) && Number.isInteger(to) ? Math.min(Math.max(to - from + 1, 0), 21) : 0;
    options = Array.from({ length: steps }, (_, i) => ({ value: `${from + i}`, label: `${from + i}` }));
  } else if ("options" in question && Array.isArray(question.options)) {
    options = question.options.filter(isRecord).map((option, i) => ({
      value: String(option["id"]),
      label: readText(option["label"] as string, text) || tx.optionName(i + 1)
    }));
    if ("other" in question && question.other === true)
      options.push({ value: KAPI_FORM_OTHER_ID, label: readText(question.otherLabel, text) || tx.otherName });
  }
  return (
    <KapiSelect
      {...field}
      searchable={options.length > 8}
      placeholder={tx.choose}
      options={choice(options, value)}
      value={value ?? null}
      onChange={(next) => onChange(next ?? undefined)}
    />
  );
};

/** Cuándo se muestra una pregunta o una sección. */
export const ConditionsEditor = ({
  owner,
  rule
}: {
  owner: KapiBuilderOwner;
  rule: KapiFormRule | undefined;
}) => {
  const { tx, apply, domId, readOnly } = useBuilderApi();
  const { questionnaire, maxConditions, errors, text } = useBuilderData();
  const conditions = conditionsOf(rule);
  const available = listConditionQuestions(questionnaire, owner);
  const has = rule !== undefined;
  const full = maxConditions !== undefined && conditions.length >= maxConditions;
  const none = available.length === 0;

  const numbers = new Map(
    summarizeQuestionnaire(questionnaire, { draft: true }).sections.flatMap((section) =>
      section.questions.map((question) => [question.questionId, question.number] as const)
    )
  );
  const nameOf = (question: KapiFormQuestion) =>
    tx.questionName(numbers.get(question.id) ?? null, readText(question.title, text) || tx.untitled);
  const questions = available.map((question) => ({ value: question.id, label: nameOf(question) }));
  const problems = listConditionProblems(questionnaire).filter(
    ({ owner: holder }) => ownerKey(holder) === ownerKey(owner)
  );
  /** El error de una condición: el de una parte, o el de la condición entera (`null`). */
  const errorOf = (index: number | null, matches: (part: string | undefined) => boolean = () => true) =>
    errors.find(
      (error) =>
        error.field === "visibleIf" &&
        matches(error.part) &&
        (error.index ?? null) === index &&
        (owner.kind === "question"
          ? error.questionId === owner.questionId
          : error.questionId === undefined && error.sectionId === owner.sectionId)
    )?.message;

  const add = () => apply((q) => addCondition(q, owner, { max: maxConditions }), { at: owner });
  const clear = () =>
    apply(
      (q, options) =>
        owner.kind === "question"
          ? updateQuestion(q, owner.questionId, { visibleIf: undefined })
          : updateSection(q, owner.sectionId, { visibleIf: undefined }, options),
      { at: owner }
    );

  return (
    <KapiStack density="compact">
      <KapiCheckbox
        id={domId(ownerKey(owner, "visibleIf"))}
        label={tx.conditions}
        checked={has}
        disabled={readOnly || (!has && none)}
        onChange={() => (has ? clear() : add())}
      />
      {!has && none && (
        <KapiText size="sm" muted>
          {tx.noConditionQuestions}
        </KapiText>
      )}
      {errorOf(null) !== undefined && (
        <KapiText size="sm" tone="danger">
          {errorOf(null)}
        </KapiText>
      )}
      {has && (
        <>
          {conditions.length > 1 && (
            <KapiSegmented
              label={tx.combine}
              size="sm"
              items={[
                { id: "all", label: tx.combineAll },
                { id: "any", label: tx.combineAny }
              ]}
              value={rule.combine}
              readOnly={readOnly}
              onChange={(combine) =>
                apply((q) => setConditionCombine(q, owner, combine as KapiFormRule["combine"]), { at: owner })
              }
            />
          )}
          {conditions.map((raw, index) => {
            const condition = (isRecord(raw) ? raw : {}) as KapiFormCondition;
            const looked = findQuestion(questionnaire, condition.question)?.question;
            const trouble = problems.find((problem) => problem.index === index)?.problem;
            const blank = trouble === "value" && !condition.value;
            const told = trouble === undefined || blank ? undefined : tx.conditionProblems[trouble];
            const hasValue =
              looked !== undefined && conditionValueKind(looked.type, condition.operator) !== "none";
            const own = (part: string | undefined) => part === "operator" || (part === "value" && hasValue);
            const sent = errorOf(index, (part) => !own(part));
            const partKey = (part: string) => domId(ownerKey(owner, `visibleIf.${index}.${part}`));
            const place = trouble === "operator" ? "operator" : trouble === "value" ? "value" : "question";
            const operators = looked === undefined ? [] : listConditionOperators(looked.type);
            const at = { kind: "condition", owner, index } as const;
            const change = (patch: Partial<KapiFormCondition>, group?: string) =>
              apply((q) => updateCondition(q, owner, index, patch), {
                at,
                ...(group !== undefined && { group: ownerKey(owner, `visibleIf.${index}.${group}`) })
              });
            const name = tx.conditionName(index + 1);
            return (
              <KapiCard key={index} nested id={domId(`card.${ownerKey(owner, `visibleIf.${index}`)}`)}>
                <KapiFieldset legend={name}>
                  <KapiGrid min="sm" density="compact">
                    <KapiSelect
                      id={domId(ownerKey(owner, `visibleIf.${index}`))}
                      label={tx.conditionQuestion}
                      placeholder={tx.choose}
                      searchable={questions.length > 8}
                      options={
                        looked === undefined
                          ? questions
                          : choice(questions, looked.id).map((option) =>
                              option.value === looked.id
                                ? { value: looked.id, label: nameOf(looked) }
                                : option
                            )
                      }
                      value={looked === undefined ? null : looked.id}
                      readOnly={readOnly}
                      error={sent ?? (place === "question" ? told : undefined)}
                      errorAnnounce={false}
                      onChange={(question) => question !== null && change({ question })}
                    />
                    <KapiSelect
                      id={partKey("operator")}
                      label={tx.conditionOperator}
                      placeholder={tx.choose}
                      options={operators.map((operator) => ({
                        value: operator,
                        label: tx.operators[operator]
                      }))}
                      value={operators.includes(condition.operator) ? condition.operator : null}
                      readOnly={readOnly}
                      error={
                        errorOf(index, (part) => part === "operator") ??
                        (place === "operator" ? told : undefined)
                      }
                      errorAnnounce={false}
                      onChange={(operator) =>
                        operator !== null && change({ operator: operator as KapiFormCondition["operator"] })
                      }
                    />
                    {looked !== undefined && (
                      <ValueField
                        id={partKey("value")}
                        question={looked}
                        condition={condition}
                        error={
                          errorOf(index, (part) => part === "value") ?? (place === "value" ? told : undefined)
                        }
                        onChange={(value, typing) => change({ value }, typing ? "value" : undefined)}
                      />
                    )}
                  </KapiGrid>
                  {!readOnly && (
                    <KapiCluster justify="end">
                      <KapiButton
                        size="sm"
                        variant="ghost"
                        aria-label={tx.actionOn(tx.remove, name)}
                        onClick={() =>
                          apply((q) => removeCondition(q, owner, index), {
                            at,
                            say: () => tx.removed(name, 0)
                          })
                        }
                      >
                        {tx.remove}
                      </KapiButton>
                    </KapiCluster>
                  )}
                </KapiFieldset>
              </KapiCard>
            );
          })}
          {!readOnly && (
            <KapiCluster>
              <KapiButton size="sm" variant="outline" disabled={full || none} onClick={add}>
                {tx.addCondition}
              </KapiButton>
              {full && (
                <KapiText size="sm" muted>
                  {tx.maxConditions(maxConditions)}
                </KapiText>
              )}
            </KapiCluster>
          )}
        </>
      )}
    </KapiStack>
  );
};
