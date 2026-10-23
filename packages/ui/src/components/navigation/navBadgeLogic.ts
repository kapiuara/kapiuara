// Lógica pura de los badges de navegación (rail, ítems de panel, grupos plegables).

/** Valor de un badge de navegación: un contador o `"dot"` (aviso sin número). */
export type KapiuaraNavBadgeValue = number | "dot";

/** Tope por defecto del contador: por encima se muestra "99+". */
export const NAV_BADGE_MAX = 99;

/** Tope de los paneles (ítems de panel y grupos plegables), que tienen más ancho: "999+". */
export const NAV_BADGE_PANEL_MAX = 999;

export type KapiuaraNavBadgeView = { kind: "dot" } | { kind: "count"; text: string };

type ViewOptions = {
  /** Tope visual del contador. */
  max?: number | undefined;
  /** Muestra el 0 (por defecto un 0 no dibuja nada: no hay nada que atender). */
  showZero?: boolean | undefined;
};

const countOf = (value: number, showZero: boolean): number | null => {
  if (Number.isNaN(value)) return null;
  const n = Math.max(0, Math.trunc(value));
  return n === 0 && !showZero ? null : n;
};

/** Qué dibujar: `null` si no hay badge (sin valor, 0 sin `showZero`, negativo o `NaN`). */
export const navBadgeView = (
  value: KapiuaraNavBadgeValue | null | undefined,
  { max = NAV_BADGE_MAX, showZero = false }: ViewOptions = {}
): KapiuaraNavBadgeView | null => {
  if (value == null) return null;
  if (value === "dot") return { kind: "dot" };
  const n = countOf(value, showZero);
  if (n === null) return null;
  return { kind: "count", text: n > max ? `${max}+` : String(n) };
};

/**
 * Texto accesible que se suma al nombre del ítem: `label` si está, si no el número completo (sin tope).
 * `null` si el badge no se dibuja o es un `dot` sin `label` (un punto solo no dice nada a un lector).
 */
export const navBadgeA11yText = (
  value: KapiuaraNavBadgeValue | null | undefined,
  label?: string,
  { showZero = false }: Pick<ViewOptions, "showZero"> = {}
): string | null => {
  if (navBadgeView(value, { showZero }) === null) return null;
  // Un label vacío no dice nada: se cae al número.
  if (label !== undefined && label.trim() !== "") return label;
  return value === "dot" || value == null ? null : String(countOf(value, showZero));
};
