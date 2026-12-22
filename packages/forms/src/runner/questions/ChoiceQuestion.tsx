import { KAPI_CHOICE_OTHER, KapiChoiceList, KapiInput, KapiSelect, KapiStack } from "@kapiuara/ui";
import type { KapiChoiceListOption } from "@kapiuara/ui";
import { KAPI_FORM_MAX_SHORT_TEXT, KAPI_FORM_OTHER_ID } from "../../model";
import type {
  KapiFormMultipleChoiceQuestion,
  KapiFormOption,
  KapiFormSingleChoiceQuestion,
  KapiFormText
} from "../../model";
import {
  multipleChoiceToValue,
  singleChoiceToValue,
  valueToMultipleChoice,
  valueToSingleChoice
} from "../valueLogic";
import { limitCodePoints, orderOptions } from "./optionsLogic";
import type { QuestionProps } from "./types";

/**
 * El texto de «Otro» con el largo que admite el evaluador. No va como `maxLength` del campo: el
 * nativo cuenta unidades UTF-16 y el evaluador puntos de código, así que cortaría un texto válido.
 */
const limitOther = (text: string): string => limitCodePoints(text, KAPI_FORM_MAX_SHORT_TEXT);

const toCards = (
  options: readonly KapiFormOption[],
  text: (text: KapiFormText | undefined) => string
): KapiChoiceListOption[] =>
  options.map((option) => ({
    id: option.id,
    label: text(option.label),
    ...(option.image !== undefined && { image: { src: option.image.src, alt: text(option.image.alt) } })
  }));

/** Una opción entre varias, en tarjetas. Con `presentation: "dropdown"` va `DropdownQuestion`. */
export const SingleChoiceQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  text,
  seed,
  labels
}: QuestionProps<KapiFormSingleChoiceQuestion>) => {
  const otherText = value?.other ?? "";
  const options = orderOptions(question.options, question.shuffleOptions, seed, question.id);
  return (
    <KapiChoiceList
      id={id}
      label={label}
      labelSize={labelSize}
      help={help}
      helpPosition="above"
      error={error}
      errorAnnounce={false}
      required={required}
      disabled={disabled}
      options={toCards(options, text)}
      {...(question.other === true && {
        other: {
          label: text(question.otherLabel) || labels.other,
          fieldLabel: labels.otherField
        }
      })}
      otherText={otherText}
      onOtherTextChange={(next) =>
        onChange(singleChoiceToValue(KAPI_CHOICE_OTHER, limitOther(next), KAPI_CHOICE_OTHER))
      }
      value={valueToSingleChoice(value, KAPI_CHOICE_OTHER)}
      onChange={(choice) => onChange(singleChoiceToValue(choice, otherText, KAPI_CHOICE_OTHER))}
    />
  );
};

/** Una opción entre varias, en una lista desplegable. «Otro» abre un campo debajo. */
export const DropdownQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  text,
  seed,
  labels
}: QuestionProps<KapiFormSingleChoiceQuestion>) => {
  const options = orderOptions(question.options, question.shuffleOptions, seed, question.id).map(
    (option) => ({
      value: option.id,
      label: text(option.label)
    })
  );
  if (question.other === true) {
    options.push({ value: KAPI_FORM_OTHER_ID, label: text(question.otherLabel) || labels.other });
  }
  const isOther = value?.option === KAPI_FORM_OTHER_ID;
  return (
    <KapiStack density="compact">
      <KapiSelect
        id={id}
        variant="field"
        label={label}
        labelSize={labelSize}
        help={help}
        helpPosition="above"
        error={error}
        errorAnnounce={false}
        required={required}
        disabled={disabled}
        placeholder={labels.selectPlaceholder}
        // Una opcional se vacía también desde el propio campo (la X, o Retroceso con el foco en él).
        clearable={!required}
        options={options}
        value={value?.option ?? null}
        onChange={(choice) => onChange(singleChoiceToValue(choice, value?.other ?? "", KAPI_FORM_OTHER_ID))}
      />
      {isOther && (
        <KapiInput
          label={labels.otherField}
          disabled={disabled}
          invalid={error !== undefined}
          value={value?.other ?? ""}
          onChange={(event) =>
            onChange(
              singleChoiceToValue(KAPI_FORM_OTHER_ID, limitOther(event.target.value), KAPI_FORM_OTHER_ID)
            )
          }
        />
      )}
    </KapiStack>
  );
};

/** Varias opciones a la vez, en tarjetas. Al llegar al máximo, las demás se apagan. */
export const MultipleChoiceQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  text,
  seed,
  labels
}: QuestionProps<KapiFormMultipleChoiceQuestion>) => {
  const otherText = value?.other ?? "";
  const chosen = valueToMultipleChoice(value, KAPI_CHOICE_OTHER);
  const options = orderOptions(question.options, question.shuffleOptions, seed, question.id);
  return (
    <KapiChoiceList
      multiple
      id={id}
      label={label}
      labelSize={labelSize}
      help={help}
      helpPosition="above"
      error={error}
      errorAnnounce={false}
      required={required}
      disabled={disabled}
      options={toCards(options, text)}
      {...(question.other === true && {
        other: {
          label: text(question.otherLabel) || labels.other,
          fieldLabel: labels.otherField
        }
      })}
      {...(question.min !== undefined && { min: question.min })}
      {...(question.max !== undefined && { max: question.max })}
      otherText={otherText}
      onOtherTextChange={(next) =>
        onChange(multipleChoiceToValue(chosen, limitOther(next), KAPI_CHOICE_OTHER))
      }
      value={chosen}
      onChange={(ids) => onChange(multipleChoiceToValue(ids, otherText, KAPI_CHOICE_OTHER))}
    />
  );
};
