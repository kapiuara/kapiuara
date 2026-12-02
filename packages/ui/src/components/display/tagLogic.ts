import { isFamilyTone, type KapiFamilyTone } from "../tone";
import type { KapiSize } from "../scaleLogic";
// Lógica pura de KapiTag (sin React): se testea acá, no en el markup.

export type KapiTagTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
/** Un paso de la escala compartida. */
export type KapiTagSize = KapiSize;

export type KapiTagClassesInput = {
  tone?: KapiTagTone | KapiFamilyTone | undefined;
  size?: KapiTagSize | undefined;
  /** Tiene botón de quitar: reserva el espacio del borde derecho. */
  removable?: boolean | undefined;
  className?: string | undefined;
};

/** Clases de un tag. */
export const tagClasses = ({
  tone = "neutral",
  size = "md",
  removable = false,
  className = ""
}: KapiTagClassesInput = {}): string =>
  [
    "kapi-tag",
    // Una familia propia de la app NO es un tono de la librería: va por `kapi-tag--family` y sus
    // variables locales. Sin esto emitía `kapi-tag--<nombre>`, una clase que no existe en ningún
    // CSS, así que la familia se aceptaba y no pintaba nada.
    isFamilyTone(tone) ? "kapi-tag--family" : `kapi-tag--${tone}`,
    `kapi-tag--${size}`,
    removable && "kapi-tag--removable",
    className
  ]
    .filter(Boolean)
    .join(" ");
