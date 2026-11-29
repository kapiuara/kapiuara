import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";
import { joinClasses } from "../rootProps";
import { slot } from "../slotsLogic";
import { SWITCH_SLOTS } from "./switchSlots";
import type { KapiClassNames } from "../slotCatalog";
import "./checkControl.css";

/** Partes de `KapiSwitch` que acepta `classNames`. */
export type KapiSwitchClassNames = KapiClassNames<"switch">;

export type KapiSwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "children"> & {
  /**
   * Texto al lado del interruptor, dentro de su propio `<label>` (como `KapiCheckbox`): lo nombra y un
   * clic en el texto lo alterna. Sin `label`, pasa `aria-label` o envuélvelo en un `KapiField`.
   */
  label?: ReactNode | undefined;
  /**
   * Línea de ayuda bajo la etiqueta, dentro del mismo `<label>`. El `<input>` la nombra por
   * `aria-describedby`, así que se anuncia después del texto, no en vez de él.
   */
  help?: ReactNode | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Clases por parte: `classNames={{ track: "mi-pista" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiSwitchClassNames | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/**
 * Interruptor (`.kapi-switch`). Con `label`, el texto va al lado dentro de la misma etiqueta (no hace
 * falta anidar otro `<label>`); sin él, pasa `aria-label` o envuélvelo en un `KapiField`, que le da id
 * (lo nombra su label), ayuda, `aria-invalid` y `aria-required`.
 * Props nativas al `<input role="switch">`; `className` a la etiqueta contenedora.
 */
export const KapiSwitch = ({
  label,
  help,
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
  const helpId = useId();
  const labelId = useId();
  const hasHelp = help != null;
  const a11y = nativeFieldProps(useKapiField(), {
    id,
    // Lista, no reemplazo: si el campo contenedor ya describía algo, la ayuda se suma.
    describedBy: [describedBy, hasHelp ? helpId : undefined].filter(Boolean).join(" ") || undefined,
    invalid,
    required,
    ariaInvalid,
    ariaRequired
  });
  /*
   * Mismo filo que en la casilla: con ayuda, el `<label>` envuelve etiqueta Y ayuda, así que el
   * nombre accesible se las comería a las dos y el lector diría la ayuda dos veces (una como
   * nombre, otra como descripción). Nombrar la etiqueta a mano lo corta. Sin ayuda no se escribe.
   */
  const nombre = hasHelp ? { "aria-labelledby": labelId } : {};
  const control = (
    <>
      <input ref={ref} type="checkbox" role="switch" {...rest} {...a11y} {...nombre} required={required} />
      <span {...slot(SWITCH_SLOTS, "track", classNames)} />
    </>
  );
  // Sin texto, el marcado de siempre: el `<label>` es el propio interruptor.
  if (label == null) return <label className={joinClasses("kapi-switch", className)}>{control}</label>;
  return (
    <label className={joinClasses("kapi-switchfield", hasHelp && "kapi-switchfield--desc", className)}>
      <span className="kapi-switch">{control}</span>
      {hasHelp ? (
        <span {...slot(SWITCH_SLOTS, "text", classNames)}>
          <span id={labelId}>{label}</span>
          <span {...slot(SWITCH_SLOTS, "help", classNames)} id={helpId}>
            {help}
          </span>
        </span>
      ) : (
        label
      )}
    </label>
  );
};
