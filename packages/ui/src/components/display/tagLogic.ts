// Lógica pura de KapiTag (sin React): se testea acá, no en el markup.

export type KapiTagTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type KapiTagSize = "sm" | "md";

export type KapiTagClassesInput = {
  tone?: KapiTagTone | undefined;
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
    `kapi-tag--${tone}`,
    size !== "md" && `kapi-tag--${size}`,
    removable && "kapi-tag--removable",
    className
  ]
    .filter(Boolean)
    .join(" ");
