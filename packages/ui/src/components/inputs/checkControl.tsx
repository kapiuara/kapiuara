import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useKapiuaraField } from "./KapiuaraField";
import { nativeFieldProps } from "./fieldLogic";

export type KapiuaraCheckControlProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Texto al lado del control. Sin `label`, pasa `aria-label`. */
  label?: ReactNode;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiuaraField` (`status="err"`). */
  invalid?: boolean;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/** Clases del `<label>` `.kapiuara-check`. Pura y exportada para testear. */
export const checkClasses = (className = ""): string =>
  ["kapiuara-check", className].filter(Boolean).join(" ");

/**
 * Base interna de KapiuaraCheckbox y KapiuaraRadio: `<label class="kapiuara-check"><input/>texto</label>`. `className` va a la etiqueta.
 * Dentro de un `KapiuaraField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`; el checkbox también el id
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
  }: KapiuaraCheckControlProps) => {
    const a11y = nativeFieldProps(useKapiuaraField(), {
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
