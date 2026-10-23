export type KapiuaraFilterChipTone = "neutral" | "primary" | "success" | "warning" | "danger";

/** Chip de `KapiuaraFilterChips`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiuaraFilterChipItem<Id extends string = string> = {
  id: Id;
  label: string;
  /** Contador opcional en píldora. */
  count?: number;
  /** Color del contador (y del chip activo si no es neutral/primary). */
  tone?: KapiuaraFilterChipTone;
};

/** Clases de un chip. Pura: es lo que se testea. */
export const filterChipClasses = (
  item: Pick<KapiuaraFilterChipItem, "tone">,
  active: boolean,
  size: "sm" | "md" = "md"
): string =>
  [
    "kapiuara-filterchip",
    `kapiuara-filterchip--${item.tone ?? "neutral"}`,
    size !== "md" && `kapiuara-filterchip--${size}`,
    active && "is-on"
  ]
    .filter(Boolean)
    .join(" ");

/** Índice del chip activo para el roving tabindex (0 si `value` no existe). */
export const activeChipIndex = (items: readonly { id: string }[], value: string): number =>
  Math.max(
    0,
    items.findIndex((it) => it.id === value)
  );

/**
 * Próximo índice al navegar con el teclado. Flechas circulares; Home/End a los extremos.
 * Devuelve `null` si la tecla no navega.
 */
export const nextChipIndex = (current: number, length: number, key: string): number | null => {
  if (length <= 0) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (current + 1) % length;
    case "ArrowLeft":
    case "ArrowUp":
      return (current - 1 + length) % length;
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
};

/** Texto accesible del chip: "Aprobados, 7". */
export const chipAriaLabel = (item: KapiuaraFilterChipItem): string =>
  item.count == null ? item.label : `${item.label}, ${item.count}`;
