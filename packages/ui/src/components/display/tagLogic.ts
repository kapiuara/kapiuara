// Lógica pura de KapiuaraTag (sin React): se testea acá, no en el markup.

export type KapiuaraTagTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type KapiuaraTagSize = "sm" | "md";

export type KapiuaraTagClassesInput = {
  tone?: KapiuaraTagTone | undefined;
  size?: KapiuaraTagSize | undefined;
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
}: KapiuaraTagClassesInput = {}): string =>
  [
    "kapiuara-tag",
    `kapiuara-tag--${tone}`,
    size !== "md" && `kapiuara-tag--${size}`,
    removable && "kapiuara-tag--removable",
    className
  ]
    .filter(Boolean)
    .join(" ");
