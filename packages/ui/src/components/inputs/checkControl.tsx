import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useCapyField } from "./CapyField";
import { nativeFieldProps } from "./fieldLogic";

export type CapyCheckControlProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Texto al lado del control. Sin `label`, pasa `aria-label`. */
  label?: ReactNode;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `CapyField` (`status="err"`). */
  invalid?: boolean;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/** Clases del `<label>` `.capy-check`. Pura y exportada para testear. */
export const checkClasses = (className = ""): string => ["capy-check", className].filter(Boolean).join(" ");

/**
 * Base interna de CapyCheckbox y CapyRadio: `<label class="capy-check"><input/>texto</label>`. `className` va a la etiqueta.
 * Dentro de un `CapyField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`; el checkbox también el id
 * (lo nombra el label del campo). El radio no: los de un grupo comparten el campo y se nombran con su `label`.
 */
export const createCheckControl = (type: "checkbox" | "radio", displayName: string) => {
  const Control = ({
    label,
    className,
    ref,
    invalid,
    id,
    required,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    ...rest
  }: CapyCheckControlProps) => {
    const a11y = nativeFieldProps(useCapyField(), {
      id,
      describedBy,
      invalid,
      required,
      ariaInvalid,
      ariaRequired,
      takeId: type !== "radio"
    });
    return (
      <label className={checkClasses(className)}>
        <input ref={ref} type={type} {...rest} {...a11y} required={required} />
        {label}
      </label>
    );
  };
  Control.displayName = displayName;
  return Control;
};
