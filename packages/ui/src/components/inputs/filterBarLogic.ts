/*
 * Cuántos filtros de `KapiFilterBar` entran en la fila (lógica pura; el componente mide y decide acá).
 *
 * Regla de prioridad de la fila, de mayor a menor: la búsqueda con su ancho mínimo, los `pinned`,
 * el botón de limpiar y las acciones (siempre en la fila, las acciones al final); después los filtros
 * a la vista, en orden, mientras entren. Los que no entran pasan a «Más filtros» en vez de bajar
 * de renglón, y cuando alguno pasa el botón de «Más filtros» también ocupa su lugar en la fila.
 * «Más filtros» nunca guarda menos de `minOverflow` filtros (`filterBarPlan`): con menos, la fila se
 * parte en un segundo renglón y quedan todos a la vista.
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

/** Lo que decide la fila: además de qué entra, cuántos filtros puede guardar «Más filtros». */
export type FilterBarPlanInput = FilterBarFitInput & {
  /**
   * Cuántos filtros lleva cada caja de `items` (un grupo con las dos fechas de un rango lleva 2).
   * Sin él, uno por caja. Un grupo es UNA caja: entra entero o pasa entero al panel.
   */
  sizes?: readonly number[] | undefined;
  /** Mínimo de filtros que puede guardar «Más filtros»: con menos, se quedan a la vista. */
  minOverflow: number;
  /** Filtros que el panel ya guarda (`more`): cuentan, porque es el mismo panel. */
  extra?: number | undefined;
  /** Cuántos de los primeros filtros no se esconden nunca (el primero, si tiene valor). */
  keep?: number | undefined;
  /**
   * Cuánto puede ceder la búsqueda (px): su mínimo de siempre, que es el que va en `reserved`, menos
   * el de la fila justa. Sin búsqueda, 0.
   */
  searchYield?: number | undefined;
};

/**
 * Cómo queda la fila: cuántos filtros a la vista (de los primeros de `items`), si la fila se parte en
 * renglones para mostrarlos todos (`wrap`) y si la búsqueda cede su mínimo (`tight`).
 */
export type FilterBarPlan = { visible: number; wrap: boolean; tight: boolean };

const filtersIn = (sizes: readonly number[] | undefined, from: number, to: number): number => {
  let total = 0;
  for (let i = from; i < to; i++) total += sizes?.[i] ?? 1;
  return total;
};

/**
 * La decisión entera de la fila. Los filtros que no entran pasan a «Más filtros» sólo si el panel
 * queda con `minOverflow` filtros o más (los suyos y los de `more`): «nunca esconder 1 o 2 cosas».
 * Con menos, quedan todos a la vista, sin botón propio: primero cede la búsqueda (`tight`, si con su
 * mínimo de fila justa entran todos en UN renglón, contando las herramientas acopladas y las acciones
 * de `reserved`), y sólo si ni así entran la fila se parte en un segundo renglón (`wrap`), con la
 * búsqueda en su mínimo de siempre. El primero con valor (`keep`) no se esconde: si no entra y hay qué
 * guardar, la fila queda justa (`tight`), como antes.
 */
export function filterBarPlan(input: FilterBarPlanInput): FilterBarPlan {
  const n = input.items.length;
  const fit = filterBarVisibleCount(input);
  if (fit >= n) return { visible: n, wrap: false, tight: false };
  const keep = Math.min(input.keep ?? 0, n);
  const visible = Math.max(fit, keep);
  const tight = fit < keep;
  // El único que no entra es el que no se esconde: nada va al panel, la búsqueda cede.
  if (visible >= n) return { visible: n, wrap: false, tight };
  const hidden = filtersIn(input.sizes, visible, n) + (input.extra ?? 0);
  if (hidden < input.minOverflow) {
    const yielded = Math.max(0, input.searchYield ?? 0);
    const fitsTight =
      yielded > 0 && filterBarRowWidth(input, n, input.toggleAlways) - yielded <= input.available;
    return fitsTight ? { visible: n, wrap: false, tight: true } : { visible: n, wrap: true, tight: false };
  }
  return { visible, wrap: false, tight };
}

/* ---- `layout="grid"`: «Más filtros» sólo cuando los filtros pasan de dos renglones ---- */

/**
 * Renglones que ocupan las celdas en una grilla de `columns` columnas, cada una con las columnas que
 * abarca (`spans`), colocadas en orden como lo hace CSS grid: una celda que no entra en lo que queda
 * del renglón empieza el siguiente, y una más ancha que la grilla ocupa el renglón entero.
 */
export function filterBarGridRows(columns: number, spans: readonly number[]): number {
  if (columns <= 0 || spans.length === 0) return 0;
  let rows = 1;
  let used = 0;
  for (const raw of spans) {
    const span = Math.min(Math.max(1, raw), columns);
    if (used + span > columns) {
      rows += 1;
      used = 0;
    }
    used += span;
  }
  return rows;
}

export type FilterBarGridInput = {
  /** Columnas de la grilla, medidas. 0 = sin medida. */
  columns: number;
  /** Columnas que abarca cada filtro fijo (`pinned`): ocupan su celda y no se esconden. */
  pinned: readonly number[];
  /** Columnas que abarca cada filtro, en el orden dado. */
  items: readonly number[];
  /** Orden de prioridad de los filtros (índices): los primeros conservan su celda. Sin él, el dado. */
  priority?: readonly number[] | undefined;
  /** Cuántos filtros lleva cada caja de `items` (un grupo lleva los suyos). */
  sizes?: readonly number[] | undefined;
  /** Renglones de filtros a la vista antes de guardar el resto. */
  maxRows: number;
  /** Mínimo de filtros que puede guardar «Más filtros». */
  minOverflow: number;
  /** Filtros que el panel ya guarda (`more`). */
  extra?: number | undefined;
};

/** Ancho y columnas con que se decidió la grilla. */
export type FilterBarColumns = { width: number; columns: number };

/** Más que cualquier barra de desplazamiento: un cambio de ancho menor puede ser sólo eso. */
const SCROLLBAR_MAX = 24;

/**
 * Las columnas con que se decide cuántos filtros quedan a la vista. Guardar filtros cambia el alto de la
 * página, y el alto pone o saca la barra de desplazamiento: en el ancho justo donde la grilla gana una
 * columna, decidir con las del momento alternaba en cada render hasta que React cortaba («Maximum update
 * depth exceeded»). Mientras el ancho no cambie más que esa barra, valen las MENOS que se midieron.
 */
export function filterBarGridColumns(last: FilterBarColumns | null, now: FilterBarColumns): FilterBarColumns {
  if (last === null || Math.abs(now.width - last.width) > SCROLLBAR_MAX) return now;
  return now.columns < last.columns ? { width: last.width, columns: now.columns } : last;
}

/**
 * Cuántos filtros de la grilla quedan a la vista (los primeros en prioridad): todos mientras entren
 * en `maxRows` renglones con los fijos, y si no los que entran; lo que sobra pasa a «Más filtros»
 * sólo si el panel queda con `minOverflow` o más. Sin medida quedan todos.
 */
export function filterBarGridVisible(input: FilterBarGridInput): number {
  const n = input.items.length;
  if (input.columns <= 0) return n;
  const priority = input.priority ?? input.items.map((_, i) => i);
  const rowsWith = (count: number) => {
    const shown = new Set(priority.slice(0, count));
    const cells = input.items.filter((_, i) => shown.has(i));
    return filterBarGridRows(input.columns, [...input.pinned, ...cells]);
  };
  let fit = n;
  while (fit > 0 && rowsWith(fit) > input.maxRows) fit -= 1;
  if (fit >= n) return n;
  let hidden = input.extra ?? 0;
  for (const at of priority.slice(fit)) hidden += input.sizes?.[at] ?? 1;
  return hidden < input.minOverflow ? n : fit;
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
