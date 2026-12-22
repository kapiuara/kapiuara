import { KapiScale } from "@kapiuara/ui";
import type { KapiFormScaleQuestion } from "../../model";
import { numberToValue } from "../valueLogic";
import { scaleDisplay } from "./scaleLogic";
import type { QuestionProps } from "./types";

/** Un valor de un rango: NPS, escala de acuerdo o diferencial semántico. */
export const ScaleQuestion = ({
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
  labels
}: QuestionProps<KapiFormScaleQuestion>) => {
  const display = scaleDisplay(
    question,
    { fromLabel: text(question.fromLabel), toLabel: text(question.toLabel) },
    labels
  );
  return (
    <KapiScale
      id={id}
      label={label}
      labelSize={labelSize}
      help={help}
      helpPosition="above"
      error={error}
      errorAnnounce={false}
      required={required}
      disabled={disabled}
      points={display.points}
      startLabel={display.startLabel}
      endLabel={display.endLabel}
      // Una escala larga (0–10) envuelve en renglones en un teléfono, en vez de apilar once cajas.
      stack={display.narrow ? "wrap" : "auto"}
      value={value?.number ?? null}
      onChange={(number) => onChange(numberToValue(number))}
    />
  );
};
