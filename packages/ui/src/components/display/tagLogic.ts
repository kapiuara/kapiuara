// Lógica pura de CapyTag (sin React): se testea acá, no en el markup.

export type CapyTagTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type CapyTagSize = "sm" | "md";

export type CapyTagClassesInput = {
  tone?: CapyTagTone;
  size?: CapyTagSize;
  /** Tiene botón de quitar: reserva el espacio del borde derecho. */
  removable?: boolean;
  className?: string;
};

/** Clases de un tag. */
export const tagClasses = ({
  tone = "neutral",
  size = "md",
  removable = false,
  className = ""
}: CapyTagClassesInput = {}): string =>
  [
    "capy-tag",
    `capy-tag--${tone}`,
    size !== "md" && `capy-tag--${size}`,
    removable && "capy-tag--removable",
    className
  ]
    .filter(Boolean)
    .join(" ");
