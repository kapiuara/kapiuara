import { KapiNumberInput } from "@kapiuara/ui";
import type { KapiFormNumberQuestion } from "../../model";
import { numberToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/**
 * Un número. El mínimo y el máximo NO se le pasan al control, que ajustaría lo escrito al salir del
 * campo: cambiarle la respuesta a alguien sin decírselo es peor que mostrarle el rango como error.
 */
export const NumberQuestion = ({
  question,
  id,
  label,
  help,
  error,
  required,
  value,
  onChange,
  disabled
}: QuestionProps<KapiFormNumberQuestion>) => (
  <KapiNumberInput
    id={id}
    label={label}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    allowNegative={question.min === undefined || question.min < 0}
    value={value?.number ?? null}
    onChange={(number) => onChange(numberToValue(number))}
  />
);
