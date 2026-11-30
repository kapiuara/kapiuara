import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { SWITCH_SLOTS as SLOTS } from "./switchSlots";
import "./checkControl.css";

/** Partes de `KapiSwitch` que acepta `classNames`: `root`, `control` (sólo con `label`) y `track`. */
export type KapiSwitchClassNames = KapiClassNames<"switch">;

export type KapiSwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children"> & {
  /**
   * Texto al lado del interruptor, dentro de su propio `<label>` (como `KapiCheckbox`): lo nombra y un
   * clic en el texto lo alterna. Sin `label`, pasa `aria-label` o envuélvelo en un `KapiField`.
   */
  label?: ReactNode | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Clases por parte: `classNames={{ track: "mi-pista" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiSwitchClassNames | undefined;
};

/**
 * Interruptor (`.kapi-switch`). Con `label`, el texto va al lado dentro de la misma etiqueta (no hace
 * falta anidar otro `<label>`); sin él, pasa `aria-label` o envuélvelo en un `KapiField`, que le da id
 * (lo nombra su label), ayuda, `aria-invalid` y `aria-required`.
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const KapiSwitch = ({
  label,
  className,
  classNames,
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
  const control = (
    <>
      <input ref={ref} type="checkbox" role="switch" {...rest} {...a11y} required={required} />
      <span {...slot(SLOTS, "track", classNames)} />
    </>
  );
  // Sin texto, el marcado de siempre: el `<label>` es el propio interruptor.
  if (label == null)
    return <label {...slot(SLOTS, "root", classNames, "kapi-switch", className)}>{control}</label>;
  return (
    <label {...slot(SLOTS, "root", classNames, "kapi-switchfield", className)}>
      <span {...slot(SLOTS, "control", classNames)}>{control}</span>
      {label}
    </label>
  );
};
