import { KapiSegmented } from "@kapiuara/ui";
import type { KapiFormYesNoQuestion } from "../../model";
import { valueToYesNo, yesNoToValue, type YesNoId } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Sí o no: dos botones, ninguno elegido de entrada. */
export const YesNoQuestion = ({
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  labels
}: QuestionProps<KapiFormYesNoQuestion>) => (
  <KapiSegmented<YesNoId>
    id={id}
    label={label}
    labelSize={labelSize}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    items={[
      { id: "yes", label: labels.yes },
      { id: "no", label: labels.no }
    ]}
    value={valueToYesNo(value)}
    onChange={(choice) => onChange(yesNoToValue(choice))}
  />
);
