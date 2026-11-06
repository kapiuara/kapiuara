import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";
import "./checkControl.css";

export type KapiCheckControlProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Texto al lado del control. Sin `label`, pasa `aria-label`. */
  label?: ReactNode;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/** Clases del `<label>` `.kapi-check`. Pura y exportada para testear. */
export const checkClasses = (className = ""): string => ["kapi-check", className].filter(Boolean).join(" ");

/**
 * Base interna de KapiCheckbox y KapiRadio: `<label class="kapi-check"><input/>texto</label>`. `className` va a la etiqueta.
 * Dentro de un `KapiField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`; el checkbox también el id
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
  }: KapiCheckControlProps) => {
    const a11y = nativeFieldProps(useKapiField(), {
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
