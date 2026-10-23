import type { InputHTMLAttributes, Ref } from "react";
import { useKapiuaraField } from "./KapiuaraField";
import { nativeFieldProps } from "./fieldLogic";

export type KapiuaraSwitchProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiuaraField` (`status="err"`). */
  invalid?: boolean;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/**
 * Interruptor de Suave (`.kapiuara-switch`). Pasa `aria-label` (no tiene texto propio) o envuélvelo en un `KapiuaraField`,
 * que le da id (lo nombra su label), ayuda, `aria-invalid` y `aria-required`.
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const KapiuaraSwitch = ({
  className,
  ref,
  invalid,
  id,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: KapiuaraSwitchProps) => {
  const a11y = nativeFieldProps(useKapiuaraField(), {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  return (
    <label className={["kapiuara-switch", className].filter(Boolean).join(" ")}>
      <input ref={ref} type="checkbox" role="switch" {...rest} {...a11y} required={required} />
      <span className="kapiuara-switch__track" />
    </label>
  );
};
