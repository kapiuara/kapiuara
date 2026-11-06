/**
 * Motor único de navegación de listas con teclado (menús, pestañas, chips, radios, checklist, select,
 * autocompletar, paleta de comandos, acordeón): qué tecla mueve (`navKeyOf`), adónde (`nextEnabledIndex`,
 * con vuelta y salteando deshabilitados) y el typeahead (`findTypeaheadMatch`). Puro. Las flechas
 * horizontales llegan ya invertidas en RTL (`logicalKeyOf`).
 */
export type MenuNavKey = "next" | "prev" | "first" | "last";

/** Eje de una lista: `vertical` (Arriba/Abajo), `horizontal` (Izquierda/Derecha) o `both`. Home/End siempre. */
export type NavAxis = "vertical" | "horizontal" | "both";

const NAV_KEYS: Record<string, { dir: MenuNavKey; axis?: "vertical" | "horizontal" | undefined }> = {
  ArrowDown: { dir: "next", axis: "vertical" },
  ArrowUp: { dir: "prev", axis: "vertical" },
  ArrowRight: { dir: "next", axis: "horizontal" },
  ArrowLeft: { dir: "prev", axis: "horizontal" },
  Home: { dir: "first" },
  End: { dir: "last" }
};

/**
 * Movimiento de una tecla en una lista del eje `axis`: abajo/derecha `next`, arriba/izquierda `prev`,
 * Home/End a los extremos. `undefined` si la tecla no navega en ese eje.
 */
export const navKeyOf = (key: string, axis: NavAxis): MenuNavKey | undefined => {
  const nav = Object.hasOwn(NAV_KEYS, key) ? NAV_KEYS[key] : undefined;
  if (!nav) return undefined;
  return axis === "both" || !nav.axis || nav.axis === axis ? nav.dir : undefined;
};

/** Índices `0..count-1` que `isDisabled` no marca, en orden (la lista que recorre `nextEnabledIndex`). */
export const enabledIndexes = (count: number, isDisabled?: (index: number) => boolean): number[] => {
  const out: number[] = [];
  for (let i = 0; i < count; i++) if (!isDisabled?.(i)) out.push(i);
  return out;
};

export type MenuKeyIntent =
  { kind: "move"; dir: MenuNavKey } | { kind: "close"; returnFocus: boolean } | { kind: "none" };

/**
 * Qué hace una tecla dentro de un menú abierto. Escape cierra y devuelve el foco al disparador; Tab
 * cierra y deja que el foco siga. Enter/Espacio quedan para los ítems `<button>` nativos.
 */
export const menuKeyIntent = (key: string): MenuKeyIntent => {
  const dir = navKeyOf(key, "vertical");
  if (dir) return { kind: "move", dir };
  if (key === "Escape") return { kind: "close", returnFocus: true };
  if (key === "Tab") return { kind: "close", returnFocus: false };
  return { kind: "none" };
};

/**
 * Próximo índice entre `enabled` (índices en orden visual), con vuelta. `-1` si no hay habilitados.
 * Si `current` no está en `enabled` (ninguno enfocado, uno deshabilitado o fuera de rango):
 * - `from: "edge"` (default): entra por el extremo (`next` el primero, `prev` el último).
 * - `from: "position"`: sigue desde la posición de `current` (`next` el primero después de él, `prev`
 *   el último antes), con vuelta. Lo usa el select, cuyo actual puede ser una opción deshabilitada.
 */
export const nextEnabledIndex = (
  current: number,
  dir: MenuNavKey,
  enabled: readonly number[],
  from: "edge" | "position" = "edge"
): number => {
  if (enabled.length === 0) return -1;
  const first = enabled[0]!;
  const last = enabled[enabled.length - 1]!;
  if (dir === "first") return first;
  if (dir === "last") return last;
  const pos = enabled.indexOf(current);
  if (pos < 0) {
    if (from === "edge") return dir === "next" ? first : last;
    return dir === "next"
      ? (enabled.find((i) => i > current) ?? first)
      : (enabled.findLast((i) => i < current) ?? last);
  }
  const step = dir === "next" ? 1 : -1;
  return enabled[(pos + step + enabled.length) % enabled.length]!;
};

/** Ventana del typeahead: las teclas que llegan dentro de este lapso se suman ("me" → "Medicina"). */
export const TYPEAHEAD_MS = 500;

/** Tecla que escribe en el typeahead de una lista: un carácter visible (el espacio activa, no busca). */
export const isTypeaheadKey = (key: string): boolean => key.length === 1 && key.trim() !== "";

/** Minúsculas y sin diacríticos: "jose" coincide con "José" (typeahead y filtros). */
export const normalizeText = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Typeahead único de las listas (WAI-ARIA): el próximo índice habilitado, después de `from` y con
 * vuelta, cuyo texto (`textOf`, sin mayúsculas ni acentos) empieza con `query`. Una sola letra busca
 * desde el siguiente; varias pueden quedarse en `from` (extienden el prefijo). Con `cycleRepeated`
 * (menús, árbol) repetir la misma letra ("aa") recorre los que empiezan con ella. Recorre por posición:
 * un `from` deshabilitado o `-1` también sirve de punto de partida. `-1` sin coincidencia.
 */
export const findTypeaheadMatch = (
  count: number,
  textOf: (index: number) => string,
  from: number,
  query: string,
  {
    isDisabled,
    cycleRepeated = false
  }: { isDisabled?: ((index: number) => boolean) | undefined; cycleRepeated?: boolean | undefined } = {}
): number => {
  const q = normalizeText(query);
  if (!q || count === 0) return -1;
  const repeated = cycleRepeated && q.length > 1 && [...q].every((c) => c === q[0]);
  const needle = repeated ? q.charAt(0) : q;
  const start = from < 0 ? 0 : q.length > 1 && !repeated ? from : from + 1;
  for (let step = 0; step < count; step++) {
    const index = (start + step) % count;
    if (!isDisabled?.(index) && normalizeText(textOf(index)).startsWith(needle)) return index;
  }
  return -1;
};

/** Índice a enfocar al abrir el menú: `preferred` (p. ej. la opción elegida) si está habilitado; si no, el primero. */
export const initialMenuFocus = (enabled: readonly number[], preferred?: number): number =>
  preferred !== undefined && enabled.includes(preferred) ? preferred : (enabled[0] ?? -1);

/** Lee el `data-menu-index` del elemento enfocado (-1 si el foco está fuera de los ítems). */
export const focusedMenuIndex = (el: Element | null): number => {
  const raw = el?.getAttribute("data-menu-index");
  return raw === null || raw === undefined ? -1 : Number(raw);
};
