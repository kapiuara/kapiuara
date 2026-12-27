import { useId, type ReactNode } from "react";
import { KapiField, useKapiField } from "./KapiField";
import {
  fieldContextValue,
  resolveFieldMessage,
  type KapiFieldContextValue,
  type KapiFieldHelpPosition,
  type KapiFieldStatus
} from "./fieldLogic";
import { present } from "./inputLogic";
import type { KapiSize } from "../scaleLogic";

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
  /** Dónde va la ayuda del campo propio (`below` por defecto). Ver `KapiFieldProps`. */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /** Con `false` el error del campo propio no lleva `role="alert"`. Ver `KapiFieldProps`. */
  errorAnnounce?: boolean | undefined;
  /** Tamaño de la etiqueta del campo propio. Ver `KapiFieldProps`. */
  labelSize?: KapiSize | undefined;
  required?: boolean | undefined;
  invalid?: boolean | undefined;
  status?: KapiFieldStatus | undefined;
  readOnly?: boolean | undefined;
  fieldClassName?: string | undefined;
  /**
   * El control recibe `error`, aunque ahora venga vacío (`"error" in props`): el envoltorio existe desde el
   * principio. Si apareciera con el primer mensaje, el control se montaría de nuevo y perdería el foco y
   * lo escrito. Dentro de un `KapiField` no: el campo es ése.
   */
  takesError?: boolean | undefined;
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
  helpPosition,
  errorAnnounce,
  labelSize,
  required,
  invalid,
  status: statusProp,
  readOnly,
  fieldClassName,
  takesError = false
}: OwnFieldOptions): OwnField => {
  const context = useKapiField();
  const autoId = useId();
  const {
    message: help,
    description,
    status,
    invalid: resolvedInvalid
  } = resolveFieldMessage(error, helpProp, invalid, statusProp);
  /*
   * `fieldClassName` cuenta como motivo para envolver. Antes no: sin etiqueta ni ayuda no había
   * envoltorio y la clase se descartaba en silencio, así que la prop a veces no hacía nada y el
   * consumidor no se enteraba. Pedir estilar el envoltorio es pedir que el envoltorio exista.
   */
  const wraps = label != null || present(help) || fieldClassName != null || (takesError && context === null);
  const controlId = id ?? (wraps ? autoId : context?.controlId);
  const helpId = present(help) ? `${controlId}-help` : undefined;
  /* Con error Y ayuda se dibujan los DOS, así que el control describe a los dos: `aria-describedby`
     acepta una lista. Ver `resolveFieldMessage`. */
  const describedBy = helpId && present(description) ? `${helpId}-desc ${helpId}` : helpId;
  const field = wraps
    ? fieldContextValue({
        controlId: controlId ?? autoId,
        labelId: label != null ? `${controlId}-label` : undefined,
        helpId: describedBy,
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
        help={helpProp}
        error={error}
        helpPosition={helpPosition}
        errorAnnounce={errorAnnounce}
        labelSize={labelSize}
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
  /* Lo que sale como `helpId` es la LISTA, porque es lo que el control pone en `aria-describedby`.
     El `helpId` pelado sigue siendo el `id` del mensaje y se le pasa aparte al `KapiField`. */
  return {
    wraps,
    field,
    outer: wraps ? null : context,
    controlId,
    autoId,
    helpId: describedBy,
    wrap
  };
};
