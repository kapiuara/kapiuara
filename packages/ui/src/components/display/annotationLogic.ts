import type { ReactNode } from "react";
import { isFamilyTone, type KapiFamilyTone } from "../tone";

export type KapiAnnotationUnderline = "dotted" | "solid" | "none";
export type KapiAnnotationTone = "primary" | "info" | "warning" | "neutral";

/** Clases del término anotado. Pura: es lo que se testea (no el markup). */
export const annotationClasses = ({
  underline = "dotted",
  tone = "primary",
  clickable = false,
  className = ""
}: {
  underline?: KapiAnnotationUnderline | undefined;
  tone?: KapiAnnotationTone | KapiFamilyTone | undefined;
  clickable?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-annotation",
    // Una familia propia de la app NO es un tono de la librería: va por `kapi-annotation--family` y sus
    // variables locales. Sin esto emitía `kapi-annotation--<nombre>`, que no existe en ningún CSS: la familia
    // se aceptaba y no pintaba nada.
    isFamilyTone(tone) ? "kapi-annotation--family" : `kapi-annotation--${tone}`,
    `kapi-annotation--${underline}`,
    clickable && "kapi-annotation--clickable",
    className
  ]
    .filter(Boolean)
    .join(" ");

export type KapiAnnotationRole = {
  /** Elemento HTML del término: button si es clickeable, span si no. */
  element: "span" | "button";
  /** tabIndex a aplicar (el button ya es focuseable; el span lo necesita para el foco por teclado). */
  tabIndex: number | undefined;
  /** "tooltip" = KapiTooltip simple; "popover" = burbuja local con título/cuerpo. */
  mode: "tooltip" | "popover";
};

/**
 * Decide elemento y modo. Popover si hay `popover` o si `info` no es texto plano
 * (KapiTooltip sólo acepta string).
 */
export const annotationRole = (
  onClick: (() => void) | undefined,
  popover: { title?: ReactNode; body: ReactNode } | undefined,
  info?: ReactNode
): KapiAnnotationRole => {
  const clickable = typeof onClick === "function";
  const plainText = typeof info === "string" || typeof info === "number" || info === undefined;
  return {
    element: clickable ? "button" : "span",
    tabIndex: clickable ? undefined : 0,
    mode: popover || !plainText ? "popover" : "tooltip"
  };
};
