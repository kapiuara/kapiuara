export type KapiFilterChipTone = "neutral" | "primary" | "success" | "warning" | "danger";

/** Chip de `KapiFilterChips`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiFilterChipItem<Id extends string = string> = {
  id: Id;
  label: string;
  /** Contador opcional en píldora. */
  count?: number;
  /** Color del contador (y del chip activo si no es neutral/primary). */
  tone?: KapiFilterChipTone;
};

/**
 * Clases de un chip. Pura: es lo que se testea.
 * Emite `kapi-filterpill*`, no `kapi-filterchip*`: esa otra clase es el control de filtro de
 * styles/kapi.css y la usan el disparador de KapiDropdown, los botones de la barra de KapiTable y
 * el buscador de la demo. Mientras la píldora la compartía, le ganaba por orden del bundle y les
 * borraba el aspecto a los tres. Ver el encabezado de KapiFilterChips.css.
 */
export const filterChipClasses = (
  item: Pick<KapiFilterChipItem, "tone">,
  active: boolean,
  size: "sm" | "md" = "md"
): string =>
  [
    "kapi-filterpill",
    `kapi-filterpill--${item.tone ?? "neutral"}`,
    size !== "md" && `kapi-filterpill--${size}`,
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
export const chipAriaLabel = (item: KapiFilterChipItem): string =>
  item.count == null ? item.label : `${item.label}, ${item.count}`;
