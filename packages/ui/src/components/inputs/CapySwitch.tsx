import type { InputHTMLAttributes, Ref } from "react";
import { useCapyField } from "./CapyField";
import { nativeFieldProps } from "./fieldLogic";

export type CapySwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children"> & {
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `CapyField` (`status="err"`). */
  invalid?: boolean;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/**
 * Interruptor de Suave (`.capy-switch`). Pasa `aria-label` (no tiene texto propio) o envuélvelo en un `CapyField`,
 * que le da id (lo nombra su label), ayuda, `aria-invalid` y `aria-required`.
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const CapySwitch = ({
  className,
  ref,
  invalid,
  id,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: CapySwitchProps) => {
  const a11y = nativeFieldProps(useCapyField(), {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  return (
    <label className={["capy-switch", className].filter(Boolean).join(" ")}>
      <input ref={ref} type="checkbox" role="switch" {...rest} {...a11y} required={required} />
      <span className="capy-switch__track" />
    </label>
  );
};
