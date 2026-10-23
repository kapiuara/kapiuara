import type { InputHTMLAttributes, Ref } from "react";
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";

export type KapiSwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children"> & {
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`status="err"`). */
  invalid?: boolean;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/**
 * Interruptor (`.kapi-switch`). Pasa `aria-label` (no tiene texto propio) o envuélvelo en un `KapiField`,
 * que le da id (lo nombra su label), ayuda, `aria-invalid` y `aria-required`.
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const KapiSwitch = ({
  className,
  ref,
  invalid,
  id,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: KapiSwitchProps) => {
  const a11y = nativeFieldProps(useKapiField(), {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  return (
    <label className={["kapi-switch", className].filter(Boolean).join(" ")}>
      <input ref={ref} type="checkbox" role="switch" {...rest} {...a11y} required={required} />
      <span className="kapi-switch__track" />
    </label>
  );
};
