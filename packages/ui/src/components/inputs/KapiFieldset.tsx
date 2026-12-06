import type { FieldsetHTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiFieldset.css";

/** Atributos nativos (`disabled`, `name`, `aria-*`, `data-*`…) van al `<fieldset>`. */
export type KapiFieldsetProps = FieldsetHTMLAttributes<HTMLFieldSetElement> & {
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
  /**
   * Nombre del grupo (`<legend>`), con el peso de un rótulo de campo. Sin `legend` el grupo no se
   * nombra: si agrupa preguntas, nombralo con `legend` o `aria-label`.
   */
  legend?: ReactNode;
};

/**
 * Un `<fieldset>` sin aspecto propio: sin borde, relleno ni margen, y sin el ancho mínimo que el
 * navegador le pone a su contenido. Agrupa controles para nombrarlos juntos (`legend`) o para
 * apagarlos de una vez con `disabled`: un `fieldset disabled` deshabilita todos los controles
 * nativos de adentro sin tocar cada formulario.
 *
 * ```tsx
 * <KapiFieldset disabled={soloLectura}>{formulario}</KapiFieldset>
 * ```
 */
export function KapiFieldset({ legend, className, children, ref, ...rest }: KapiFieldsetProps) {
  return (
    <fieldset {...rest} ref={ref} className={joinClasses("kapi-fieldset", className)}>
      {legend != null && <legend className="kapi-fieldset__legend">{legend}</legend>}
      {children}
    </fieldset>
  );
}
