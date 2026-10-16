import { forwardRef, type InputHTMLAttributes } from "react";

export type CapySwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children">;

/**
 * Interruptor de Suave (`.capy-switch`). Pasá `aria-label` (no tiene texto propio).
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const CapySwitch = forwardRef<HTMLInputElement, CapySwitchProps>(function CapySwitch(
  { className, ...rest },
  ref
) {
  return (
    <label className={["capy-switch", className].filter(Boolean).join(" ")}>
      <input ref={ref} type="checkbox" role="switch" {...rest} />
      <span className="capy-switch__track" />
    </label>
  );
});

export default CapySwitch;
