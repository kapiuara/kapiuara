import { KapiConstantSum } from "@kapiuara/ui";
import type { KapiFormConstantSumQuestion } from "../../model";
import { amountsToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Repartir un total entre opciones, con la suma a la vista. */
export const ConstantSumQuestion = ({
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
  text
}: QuestionProps<KapiFormConstantSumQuestion>) => (
  <KapiConstantSum
    id={id}
    label={label}
    labelSize={labelSize}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    options={question.options.map((option) => ({ id: option.id, label: text(option.label) }))}
    total={question.total}
    value={value?.amounts ?? {}}
    onChange={(amounts) => onChange(amountsToValue(amounts))}
  />
);
