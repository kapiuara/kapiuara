import { KapiInput, KapiTextarea } from "@kapiuara/ui";
import type { KapiFormLongTextQuestion, KapiFormShortTextQuestion } from "../../model";
import { textToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Texto de una línea. */
export const ShortTextQuestion = ({
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled
}: QuestionProps<KapiFormShortTextQuestion>) => (
  <KapiInput
    id={id}
    label={label}
    labelSize={labelSize}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    value={value?.text ?? ""}
    onChange={(event) => onChange(textToValue(event.target.value))}
  />
);

/** Texto de varias líneas: crece con lo que se escribe. */
export const LongTextQuestion = ({
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled
}: QuestionProps<KapiFormLongTextQuestion>) => (
  <KapiTextarea
    id={id}
    label={label}
    labelSize={labelSize}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    autosize
    rows={4}
    maxRows={12}
    value={value?.text ?? ""}
    onChange={(event) => onChange(textToValue(event.target.value))}
  />
);
