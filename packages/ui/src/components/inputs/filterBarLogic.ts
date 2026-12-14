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
 * Con la fila justa (`kapi-filterbar--tight`), lo que ocupa todo lo que va en la fila además de la
 * búsqueda y el primer filtro con valor: las cajas de `reserved` (SIN la búsqueda), el botón si
 * `withToggle`, y las separaciones entre todas las cajas, contando la de la búsqueda si `withSearch`.
 * El CSS acota el filtro a `100% − búsqueda justa − esto`; la base justa de la búsqueda vive en el CSS.
 */
export function filterBarLeadRest(
  input: FilterBarFitInput,
  withToggle: boolean,
  withSearch: boolean
): number {
  return filterBarRowWidth({ ...input, items: [0] }, 1, withToggle) + (withSearch ? input.gap : 0);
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

/* ---- Filtros activos primero: un filtro con valor no se esconde detrás de «Más filtros» ---- */

/** Profundidad máxima que se baja por `children` buscando el control (un `KapiField` alrededor). */
const ACTIVE_DEPTH = 3;

const hasValue = (value: unknown): boolean => {
  if (value === undefined || value === null || value === "" || value === false) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof Date) return true;
  // Un rango (`{ from, to }`) está puesto si alguno de sus extremos lo está.
  if (typeof value === "object") return Object.values(value).some(hasValue);
  return true;
};

/**
 * ¿El filtro tiene un valor puesto? Mira las props del elemento (`value` o `checked`, el contrato de
 * campo de la librería) y, si no las trae, sus `children` hasta tres niveles, para encontrar el
 * control dentro de un envoltorio. Recibe un nodo de React sin importar React (duck typing): un
 * texto, `null` o un elemento sin esas props no está activo.
 */
export function filterBarChildActive(node: unknown, depth = 0): boolean {
  if (Array.isArray(node)) return node.some((n) => filterBarChildActive(n, depth));
  if (node === null || typeof node !== "object" || !("props" in node)) return false;
  const props = (node as { props: unknown }).props;
  if (props === null || typeof props !== "object") return false;
  const p = props as { value?: unknown; checked?: unknown; children?: unknown };
  if ("value" in p) return hasValue(p.value);
  if ("checked" in p) return p.checked === true;
  return depth < ACTIVE_DEPTH && filterBarChildActive(p.children, depth + 1);
}

/**
 * Orden de prioridad de los filtros para los lugares de la fila: primero los activos, después los
 * vacíos, cada grupo en el orden dado. Devuelve índices; la fila y el panel se dibujan igual en el
 * orden original, esto sólo decide cuáles quedan a la vista.
 */
export function filterBarPriority(active: readonly boolean[]): number[] {
  const idx = active.map((_, i) => i);
  return [...idx.filter((i) => active[i]), ...idx.filter((i) => !active[i])];
}

/**
 * Cuánto más ancho sería un filtro sin cortes: la suma de lo que desborda cada caja de texto cortada
 * con «…». Las cajas cortadas una dentro de otra comparten `group` (su caja cortada de más afuera) y
 * cuentan una vez, con su corte mayor. Un filtro con varias cajas (un fragmento) suma las suyas: con
 * sólo el corte más grande su ancho daba de menos y la fila justa entraba y salía sin parar.
 */
export const filterBarOverflow = (cuts: readonly { group: number; cut: number }[]): number => {
  const byGroup = new Map<number, number>();
  for (const { group, cut } of cuts) byGroup.set(group, Math.max(byGroup.get(group) ?? 0, cut));
  let total = 0;
  for (const cut of byGroup.values()) total += cut;
  return total;
};

/** Cómo queda la fila: con la búsqueda cediendo su mínimo (`tight`) y cuántos filtros a la vista. */
export type FilterBarLayout = { tight: boolean; visible: number };
/** Lo decidido para un ancho de contenedor: las disposiciones que ya se probaron y, si hubo vaivén, la fija. */
export type FilterBarLatch = {
  available: number;
  seen: FilterBarLayout[];
  current: FilterBarLayout;
  locked: FilterBarLayout | null;
};

const sameLayout = (a: FilterBarLayout, b: FilterBarLayout) => a.tight === b.tight && a.visible === b.visible;

/**
 * La barra se mide en un layout effect en cada render, y lo que mide depende de lo que decidió: la
 * fila holgada puede no entrar y la justa sí, y medida justa parecer que la holgada entra. Sin freno,
 * eso alterna para siempre (React #185). Regla: para un mismo ancho de contenedor cada disposición se
 * prueba una vez; volver a una ya probada es un vaivén, y la fila queda fija en la que seguro entra
 * (justa si alguna lo fue, con el menor número de filtros) hasta que cambie el ancho o los filtros.
 * Medio píxel de diferencia es el mismo ancho.
 */
export function filterBarSettle(
  latch: FilterBarLatch | null,
  available: number,
  proposal: FilterBarLayout
): { latch: FilterBarLatch; layout: FilterBarLayout } {
  if (latch === null || Math.abs(latch.available - available) > 0.5) {
    return { latch: { available, seen: [proposal], current: proposal, locked: null }, layout: proposal };
  }
  if (latch.locked) return { latch, layout: latch.locked };
  if (sameLayout(proposal, latch.current)) return { latch, layout: latch.current };
  if (latch.seen.some((l) => sameLayout(l, proposal))) {
    const all = [...latch.seen, proposal];
    const locked = {
      tight: all.some((l) => l.tight),
      visible: Math.min(...all.map((l) => l.visible))
    };
    return { latch: { ...latch, current: locked, locked }, layout: locked };
  }
  return { latch: { ...latch, seen: [...latch.seen, proposal], current: proposal }, layout: proposal };
}
