import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type TextareaHTMLAttributes
} from "react";
import { CapyField, useCapyField, type CapyFieldStatus } from "./CapyField";
import { fieldControlProps, joinIds } from "./fieldLogic";

export type CapyInputSize = "sm" | "md" | "lg";

/** Props propias de Suave, comunes a input y textarea. */
type CapyInputOwnProps = {
  /** Escala de control compartida con botones y selects. */
  size?: CapyInputSize;
  /** Validación: borde verde (`ok`) o rojo (`err`). */
  status?: CapyFieldStatus;
  /** Angosto y centrado (notas, cantidades en celdas). */
  num?: boolean;
  /** Etiqueta. Si hay `label` o `help`, el control se envuelve en un `CapyField`. */
  label?: ReactNode;
  /** Agrega el asterisco de obligatorio a la etiqueta. */
  required?: boolean;
  /** Ayuda / mensaje de error bajo el control (toma el color de `status`). */
  help?: ReactNode;
  /** Clase del `CapyField` contenedor (si lo hay). `className` va al control. */
  fieldClassName?: string;
};

export type CapyInputProps = CapyInputOwnProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
    multiline?: false;
  };

export type CapyTextareaProps = CapyInputOwnProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size"> & {
    /** Renderiza un `<textarea>` en vez de un `<input>`. */
    multiline: true;
  };

/** Clases del control. Pura y exportada: es lo que se testea (no el markup). */
export const inputClasses = ({
  size = "md",
  status,
  num = false,
  className = ""
}: { size?: CapyInputSize; status?: CapyFieldStatus; num?: boolean; className?: string } = {}): string =>
  [
    "capy-input",
    size !== "md" && `capy-input--${size}`,
    num && "capy-input--num",
    status && `capy-input--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

type CapyInputComponent = {
  (props: CapyInputProps & RefAttributes<HTMLInputElement>): ReactElement | null;
  (props: CapyTextareaProps & RefAttributes<HTMLTextAreaElement>): ReactElement | null;
  displayName?: string;
};

const CapyInputImpl = forwardRef<HTMLInputElement | HTMLTextAreaElement, CapyInputProps | CapyTextareaProps>(
  function CapyInput(props, ref) {
    const { size, status, num, label, required, help, fieldClassName, className, multiline, id, ...rest } =
      props;
    const field = useCapyField();
    const wraps = label != null || Boolean(help);
    const autoId = useId();
    const controlId = id ?? (wraps ? autoId : field?.controlId);
    const helpId = help ? `${controlId}-help` : undefined;
    const a11y = {
      // Si se envuelve solo, el campo es el suyo; si no, toma el del `CapyField` que lo contiene.
      ...fieldControlProps(wraps ? null : field, {
        id: controlId,
        describedBy: joinIds(helpId, (rest as { "aria-describedby"?: string })["aria-describedby"]),
        invalid: status ? status === "err" : undefined
      }),
      required,
      className: inputClasses({ size, status, num, className })
    };

    const control = multiline ? (
      <textarea
        ref={ref as Ref<HTMLTextAreaElement>}
        {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        {...a11y}
      />
    ) : (
      <input
        ref={ref as Ref<HTMLInputElement>}
        {...(rest as InputHTMLAttributes<HTMLInputElement>)}
        {...a11y}
      />
    );

    if (!wraps) return control;
    return (
      <CapyField
        label={label}
        htmlFor={controlId}
        required={required}
        help={help}
        helpId={helpId}
        status={status}
        className={fieldClassName}
      >
        {control}
      </CapyField>
    );
  }
);

/**
 * Campo de texto de Suave (`.capy-input`). `<input>` por defecto; con `multiline` es un `<textarea>`.
 * Con `label` / `help` se envuelve en un `CapyField` y conecta label, ayuda y `aria-invalid`.
 */
export const CapyInput = CapyInputImpl as CapyInputComponent;
CapyInput.displayName = "CapyInput";

export default CapyInput;
