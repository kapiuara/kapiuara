import type { ReactNode } from "react";

export type CapyAnnotationUnderline = "dotted" | "solid" | "none";
export type CapyAnnotationTone = "primary" | "info" | "warning" | "neutral";

/** Clases del término anotado. Pura: es lo que se testea (no el markup). */
export const annotationClasses = ({
  underline = "dotted",
  tone = "primary",
  clickable = false,
  className = ""
}: {
  underline?: CapyAnnotationUnderline | undefined;
  tone?: CapyAnnotationTone | undefined;
  clickable?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "capy-annotation",
    `capy-annotation--${tone}`,
    `capy-annotation--${underline}`,
    clickable && "capy-annotation--clickable",
    className
  ]
    .filter(Boolean)
    .join(" ");

export type CapyAnnotationRole = {
  /** Elemento HTML del término: button si es clickeable, span si no. */
  element: "span" | "button";
  /** tabIndex a aplicar (el button ya es focuseable; el span lo necesita para el foco por teclado). */
  tabIndex: number | undefined;
  /** "tooltip" = CapyTooltip simple; "popover" = burbuja local con título/cuerpo. */
  mode: "tooltip" | "popover";
};

/**
 * Decide elemento y modo. Popover si hay `popover` o si `info` no es texto plano
 * (CapyTooltip sólo acepta string).
 */
export const annotationRole = (
  onClick: (() => void) | undefined,
  popover: { title?: ReactNode; body: ReactNode } | undefined,
  info?: ReactNode
): CapyAnnotationRole => {
  const clickable = typeof onClick === "function";
  const plainText = typeof info === "string" || typeof info === "number" || info === undefined;
  return {
    element: clickable ? "button" : "span",
    tabIndex: clickable ? undefined : 0,
    mode: popover || !plainText ? "popover" : "tooltip"
  };
};
