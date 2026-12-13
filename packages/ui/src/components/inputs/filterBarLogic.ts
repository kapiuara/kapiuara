/*
 * Cuántos filtros de `KapiFilterBar` entran en la fila (lógica pura; el componente mide y decide acá).
 *
 * Regla de prioridad de la fila, de mayor a menor: la búsqueda con su ancho mínimo, los `pinned`,
 * el botón de limpiar y las acciones (siempre en la fila, las acciones al final); después los filtros
 * a la vista, en orden, mientras entren. Los que no entran pasan a «Más filtros» en vez de bajar
 * de renglón, y cuando alguno pasa el botón de «Más filtros» también ocupa su lugar en la fila.
 */

export type FilterBarFitInput = {
  /** Ancho interior de la fila, en px. */
  available: number;
  /** Ancho de cada caja que siempre va en la fila (búsqueda a su mínimo, pinned, limpiar, acciones). */
  reserved: readonly number[];
  /** Ancho de cada filtro a la vista, en orden. */
  items: readonly number[];
  /** Ancho del botón «Más filtros». */
  toggle: number;
  /** El botón se ve igual (hay filtros en `more`), aunque entren todos. */
  toggleAlways: boolean;
  /** Separación entre cajas de la fila, en px. */
  gap: number;
  /** Separación entre filtros dentro de su grupo, en px. */
  itemGap: number;
};

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Ancho que pide la fila con los primeros `count` filtros (y el botón si `withToggle`). */
export function filterBarRowWidth(input: FilterBarFitInput, count: number, withToggle: boolean): number {
  const { reserved, items, toggle, gap, itemGap } = input;
  const shown = items.slice(0, count);
  const boxes = reserved.length + (count > 0 ? 1 : 0) + (withToggle ? 1 : 0);
  return (
    sum(reserved) +
    sum(shown) +
    Math.max(0, count - 1) * itemGap +
    (withToggle ? toggle : 0) +
    Math.max(0, boxes - 1) * gap
  );
}

/**
 * Cuántos filtros quedan en la fila: todos si entran, y si no los primeros que entran dejando lugar
 * para el botón «Más filtros». Sin medida (ancho 0, p. ej. sin layout) quedan todos.
 */
export function filterBarVisibleCount(input: FilterBarFitInput): number {
  const n = input.items.length;
  if (input.available <= 0) return n;
  if (filterBarRowWidth(input, n, input.toggleAlways) <= input.available) return n;
  for (let k = n - 1; k > 0; k--) {
    if (filterBarRowWidth(input, k, true) <= input.available) return k;
  }
  return 0;
}

/**
 * Ancho de un grupo sin caja propia (`pinned` en escritorio, con `display: contents`): la suma de
 * sus cajas más las separaciones de la fila entre ellas.
 */
export function filterBarGroupWidth(widths: readonly number[], gap: number): number {
  return widths.length === 0 ? 0 : sum(widths) + (widths.length - 1) * gap;
}

/**
 * Las acciones de la barra en un teléfono: la ÚLTIMA queda a la vista (es la principal por
 * convención: «Agregar» va al final) y las demás van al menú ⋯. Con una sola, no hay menú.
 */
export function filterBarPhoneActions<T>(actions: readonly T[]): { lead: T | null; overflow: T[] } {
  if (actions.length === 0) return { lead: null, overflow: [] };
  return { lead: actions[actions.length - 1]!, overflow: actions.slice(0, -1) };
}
