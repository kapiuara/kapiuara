import { KapiDatePicker } from "@kapiuara/ui";
import type { KapiFormDateQuestion } from "../../model";
import { dateToValue, isoToDate } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Una fecha, escrita o elegida en el calendario. Los días fuera del rango no se pueden elegir. */
export const DateQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled
}: QuestionProps<KapiFormDateQuestion>) => {
  const min = isoToDate(question.min);
  const max = isoToDate(question.max);
  return (
    <KapiDatePicker
      id={id}
      mode="date"
      variant="field"
      label={label}
      labelSize={labelSize}
      help={help}
      helpPosition="above"
      error={error}
      errorAnnounce={false}
      required={required}
      disabled={disabled}
      value={isoToDate(value?.date)}
      onChange={(date) => onChange(dateToValue(date))}
      {...(min !== null && { min })}
      {...(max !== null && { max })}
    />
  );
};
