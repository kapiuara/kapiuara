import { KapiNumberInput } from "@kapiuara/ui";
import { useState } from "react";
import type { KapiFormNumberQuestion } from "../../model";
import { MAX_NUMBER_DECIMALS, numberDecimals, numberToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/**
 * Un número. El mínimo y el máximo NO se le pasan al control, que ajustaría lo escrito al salir del
 * campo: cambiarle la respuesta a alguien sin decírselo es peor que mostrarle el rango como error.
 *
 * Los decimales siguen a lo escrito. El control los fija (dos por defecto) y con eso mostraría una
 * edad como «30,00»; con cero no dejaría escribir una coma. Por eso mientras se escribe admite hasta
 * el tope, y al salir muestra los que tiene el número.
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
}: QuestionProps<KapiFormNumberQuestion>) => {
  const [editing, setEditing] = useState(false);
  return (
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
      decimals={editing ? MAX_NUMBER_DECIMALS : numberDecimals(value?.number)}
      value={value?.number ?? null}
      onChange={(number) => onChange(numberToValue(number))}
      onFocus={() => setEditing(true)}
      onBlur={() => setEditing(false)}
    />
  );
};
