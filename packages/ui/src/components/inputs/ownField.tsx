import { useId, type ReactNode } from "react";
import { KapiField, useKapiField } from "./KapiField";
import {
  fieldContextValue,
  resolveFieldMessage,
  type KapiFieldContextValue,
  type KapiFieldStatus
} from "./fieldLogic";
import { present } from "./inputLogic";

/**
 * Helper interno (no se exporta): el campo propio de un control de valor. Con `label` o `help` el
 * control se envuelve solo en un `KapiField`, igual en todos (Input, Textarea, Select, DatePicker…),
 * así `<KapiSelect label>` y `<KapiField label><KapiSelect/></KapiField>` dibujan lo mismo.
 */
export type OwnFieldOptions = {
  id?: string | undefined;
  label?: ReactNode | undefined;
  help?: ReactNode | undefined;
  /** El motivo por el que el campo está mal: reemplaza a `help` y lo marca inválido. Ver `KapiFieldProps`. */
  error?: ReactNode | undefined;
  required?: boolean | undefined;
  invalid?: boolean | undefined;
  status?: KapiFieldStatus | undefined;
  readOnly?: boolean | undefined;
  fieldClassName?: string | undefined;
};

export type OwnField = {
  /** El control se envuelve en su propio `KapiField`. */
  wraps: boolean;
  /**
   * El campo que rige al control: el propio si se envuelve (ids, label, ayuda y estado), si no el del
   * `KapiField` que lo contiene (o `null`).
   */
  field: KapiFieldContextValue | null;
  /** El `KapiField` que lo contiene; `null` si se envuelve solo (los controles nativos se nombran por `for`). */
  outer: KapiFieldContextValue | null;
  /** `id` del control: el propio, el automático del campo propio o el del campo que lo contiene. */
  controlId: string | undefined;
  /** Id automático de respaldo para controles que siempre necesitan uno. */
  autoId: string;
  /** Id de la ayuda propia (si hay `help`). */
  helpId: string | undefined;
  /** Envuelve el control en el `KapiField` propio, o lo devuelve tal cual. */
  wrap: (control: ReactNode) => ReactNode;
};

export const useOwnField = ({
  id,
  label,
  help: helpProp,
  error,
  required,
  invalid,
  status: statusProp,
  readOnly,
  fieldClassName
}: OwnFieldOptions): OwnField => {
  const context = useKapiField();
  const autoId = useId();
  const {
    message: help,
    status,
    invalid: resolvedInvalid
  } = resolveFieldMessage(error, helpProp, invalid, statusProp);
  const wraps = label != null || present(help);
  const controlId = id ?? (wraps ? autoId : context?.controlId);
  const helpId = present(help) ? `${controlId}-help` : undefined;
  const field = wraps
    ? fieldContextValue({
        controlId: controlId ?? autoId,
        labelId: label != null ? `${controlId}-label` : undefined,
        helpId,
        required,
        status,
        readOnly
      })
    : context;
  const wrap = (control: ReactNode): ReactNode =>
    wraps ? (
      <KapiField
        label={label}
        htmlFor={controlId}
        required={required}
        help={help}
        helpId={helpId}
        invalid={resolvedInvalid}
        status={status === "err" ? undefined : status}
        readOnly={readOnly}
        className={fieldClassName}
      >
        {control}
      </KapiField>
    ) : (
      control
    );
  return { wraps, field, outer: wraps ? null : context, controlId, autoId, helpId, wrap };
};
