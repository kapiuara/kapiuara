import { enabledIndexes, navKeyOf, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import type { KapiSize } from "../scaleLogic";

export type KapiFilterChipTone = "neutral" | "primary" | "success" | "warning" | "danger";

/** Chip de `KapiFilterChips`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiFilterChipItem<Id extends string = string> = {
  id: Id;
  label: string;
  /** Contador opcional en píldora. */
  count?: number | undefined;
  /** Color del contador (y del chip activo si no es neutral/primary). */
  tone?: KapiFilterChipTone | undefined;
  /** Chip no elegible: se ve atenuado y el teclado lo saltea. */
  disabled?: boolean | undefined;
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
  size: KapiSize = "md"
): string =>
  [
    "kapi-filterpill",
    `kapi-filterpill--${item.tone ?? "neutral"}`,
    `kapi-filterpill--${size}`,
    active && "is-on"
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Índice del chip activo para el roving tabindex. Si `value` no existe (o el chip está deshabilitado),
 * el primero elegible; 0 si ninguno lo es.
 */
export const activeChipIndex = (
  items: readonly { id: string }[],
  value: string,
  isDisabled?: (index: number) => boolean
): number => {
  const active = items.findIndex((it) => it.id === value);
  if (active >= 0 && !isDisabled?.(active)) return active;
  return Math.max(
    0,
    items.findIndex((_, i) => !isDisabled?.(i))
  );
};

/**
 * Próximo índice al navegar con el teclado. Flechas circulares; Home/End a los extremos; los índices
 * que `isDisabled` marca se saltean (mismo motor que los menús, `nextEnabledIndex`).
 * Devuelve `null` si la tecla no navega o no hay a dónde ir.
 */
export const nextChipIndex = (
  current: number,
  length: number,
  key: string,
  isDisabled?: (index: number) => boolean
): number | null => {
  const dir = navKeyOf(key, "both");
  if (!dir || length <= 0) return null;
  const next = nextEnabledIndex(current, dir, enabledIndexes(length, isDisabled));
  return next < 0 ? null : next;
};

/**
 * Texto accesible del chip: "Aprobados 7".
 *
 * El separador es un ESPACIO y no una coma, aunque la coma lea mejor. El chip muestra la etiqueta y
 * el contador uno al lado del otro, así que su texto visible es "Aprobados 7"; con la coma, ese
 * texto deja de ser una sub-cadena del nombre accesible y se incumple «Label in Name» (WCAG 2.5.3,
 * `label-content-name-mismatch` de axe, severidad serious). En concreto: alguien que maneja la
 * interfaz por voz dice lo que ve —"Aprobados 7"— y el comando no engancha con el control.
 */
export const chipAriaLabel = (item: KapiFilterChipItem): string =>
  item.count == null ? item.label : `${item.label} ${item.count}`;
