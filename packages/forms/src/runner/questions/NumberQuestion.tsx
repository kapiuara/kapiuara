import { KapiNumberInput } from "@kapiuara/ui";
import type { KapiFormNumberQuestion } from "../../model";
import { numberToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/**
 * Un número. Los decimales quedan como se escribieron (`decimals="auto"`): una edad se lee «30» y no
 * «30,00», y 3,25 no se redondea.
 *
 * El control no ajusta lo escrito al rango (`clamp={false}`): cambiarle la respuesta a alguien sin
 * decírselo es peor que mostrarle el rango como error, y ese error lo da el evaluador. El mínimo y
 * el máximo tampoco se le pasan, porque sin el ajuste el control no hace nada con ellos.
 *
 * El número se lee desde el inicio y en una caja angosta: alineado al final de un campo a todo el
 * ancho quedaba lejos del título de la pregunta.
 */
export const NumberQuestion = ({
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
}: QuestionProps<KapiFormNumberQuestion>) => (
  <KapiNumberInput
    id={id}
    label={label}
    labelSize={labelSize}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    allowNegative={question.min === undefined || question.min < 0}
    decimals="auto"
    clamp={false}
    align="start"
    width="sm"
    value={value?.number ?? null}
    onChange={(number) => onChange(numberToValue(number))}
  />
);
