import type { InputHTMLAttributes, Ref } from "react";

export type CapySwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children"> & {
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/**
 * Interruptor de Suave (`.capy-switch`). Pasá `aria-label` (no tiene texto propio).
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const CapySwitch = ({ className, ref, ...rest }: CapySwitchProps) => {
  return (
    <label className={["capy-switch", className].filter(Boolean).join(" ")}>
      <input ref={ref} type="checkbox" role="switch" {...rest} />
      <span className="capy-switch__track" />
    </label>
  );
};
