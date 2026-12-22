import { KapiCallout, KapiCheckbox, KapiFieldset, KapiStack } from "@kapiuara/ui";
import type { KapiFormConsentQuestion } from "../../model";
import { consentToValue } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Un consentimiento: lo que se acepta, a la vista, y una casilla. */
export const ConsentQuestion = ({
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
}: QuestionProps<KapiFormConsentQuestion>) => {
  const statementId = `${id}-statement`;
  return (
    <KapiFieldset
      legend={label}
      labelSize={labelSize}
      help={help}
      helpPosition="above"
      error={error}
      errorAnnounce={false}
      required={required}
    >
      <KapiStack density="compact">
        <KapiCallout id={statementId}>{text(question.statement)}</KapiCallout>
        <KapiCheckbox
          id={id}
          label={labels.consentAccept}
          aria-describedby={statementId}
          required={required}
          invalid={error !== undefined}
          disabled={disabled}
          checked={value?.accepted === true}
          onChange={(event) => onChange(consentToValue(event.target.checked))}
        />
      </KapiStack>
    </KapiFieldset>
  );
};
