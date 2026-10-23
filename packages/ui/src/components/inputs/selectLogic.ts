/** Lógica pura de KapiuaraSelect: aplanado, filtro, navegación por teclado, valor y posicionamiento del menú. */
import { placePopover } from "../overlays/popoverLogic";

export type KapiuaraSelectOption<T = unknown> = {
  value: string;
  label: string;
  disabled?: boolean;
  data?: T;
};
export type KapiuaraSelectGroup<T = unknown> = { label: string; options: KapiuaraSelectOption<T>[] };
export type KapiuaraSelectEntry<T = unknown> = KapiuaraSelectOption<T> | KapiuaraSelectGroup<T>;

/** Valor público del select: `string` (simple), `string[]` (múltiple) o `null` (vacío). */
export type KapiuaraSelectValue = string | string[] | null;

export const isGroup = <T>(entry: KapiuaraSelectEntry<T>): entry is KapiuaraSelectGroup<T> =>
  "options" in entry && Array.isArray(entry.options);

/** Minúsculas + sin diacríticos: "jose" matchea "José". */
export const normalizeText = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Aplana grupos en una lista de opciones (orden visual = orden de navegación por teclado). */
export const flattenOptions = <T>(entries: readonly KapiuaraSelectEntry<T>[]): KapiuaraSelectOption<T>[] =>
  entries.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));

/**
 * Filtra por label (sin distinguir mayúsculas ni acentos). Los grupos conservan solo las opciones que
 * matchean y se descartan si quedan vacíos. Query vacía = sin filtro.
 */
export const filterOptions = <T>(
  entries: readonly KapiuaraSelectEntry<T>[],
  query: string
): KapiuaraSelectEntry<T>[] => {
  const q = normalizeText(query.trim());
  if (!q) return [...entries];
  const matches = (opt: KapiuaraSelectOption<T>) => normalizeText(opt.label).includes(q);
  const result: KapiuaraSelectEntry<T>[] = [];
  for (const entry of entries) {
    if (isGroup(entry)) {
      const options = entry.options.filter(matches);
      if (options.length > 0) result.push({ ...entry, options });
    } else if (matches(entry)) {
      result.push(entry);
    }
  }
  return result;
};

export type ActiveDirection = "next" | "prev" | "first" | "last";

type Navigable = { disabled?: boolean };

/**
 * Próximo índice activo saltando deshabilitadas, con wrap. `first`/`last` = Home/End.
 * Devuelve -1 si no hay ninguna opción habilitada.
 */
export const nextActiveIndex = (
  current: number,
  dir: ActiveDirection,
  items: readonly Navigable[]
): number => {
  const count = items.length;
  if (!items.some((item) => !item.disabled)) return -1;
  if (dir === "first") return items.findIndex((item) => !item.disabled);
  if (dir === "last") {
    for (let i = count - 1; i >= 0; i--) if (!items[i]?.disabled) return i;
    return -1;
  }
  const step = dir === "next" ? 1 : -1;
  let index = current < 0 || current >= count ? (step === 1 ? -1 : count) : current;
  for (let n = 0; n < count; n++) {
    index = (index + step + count) % count;
    if (!items[index]?.disabled) return index;
  }
  return -1;
};

/** Normaliza el valor al modo del select: múltiple → `string[]`, simple → `string | null`. */
export const normalizeValue = (
  value: KapiuaraSelectValue | undefined,
  multiple: boolean
): KapiuaraSelectValue => {
  if (multiple) {
    if (Array.isArray(value)) return value;
    return value == null ? [] : [value];
  }
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
};

/** Valor resultante de elegir una opción: simple → la opción; múltiple → la agrega o la quita. */
export const toggleValue = (
  value: KapiuaraSelectValue | undefined,
  optionValue: string,
  multiple: boolean
): KapiuaraSelectValue => {
  if (!multiple) return optionValue;
  const current = normalizeValue(value, true) as string[];
  return current.includes(optionValue) ? current.filter((v) => v !== optionValue) : [...current, optionValue];
};

/** Opciones seleccionadas, en el orden del valor (así los chips respetan el orden de selección). */
export const selectedOptions = <T>(
  entries: readonly KapiuaraSelectEntry<T>[],
  value: KapiuaraSelectValue | undefined
): KapiuaraSelectOption<T>[] => {
  const wanted = normalizeValue(value, true) as string[];
  const flat = flattenOptions(entries);
  const result: KapiuaraSelectOption<T>[] = [];
  for (const v of wanted) {
    const opt = flat.find((o) => o.value === v);
    if (opt) result.push(opt);
  }
  return result;
};

/** Texto del valor para lectores de pantalla / vista simple: labels unidos o el placeholder. */
export const displayLabel = (selected: readonly { label: string }[], placeholder: string): string =>
  selected.length > 0 ? selected.map((o) => o.label).join(", ") : placeholder;

/** Índice activo al abrir el menú: la primera seleccionada habilitada, o el borde pedido. */
export const initialActiveIndex = (
  items: readonly KapiuaraSelectOption<unknown>[],
  selectedValues: readonly string[],
  edge: "selected" | "first" | "last" = "selected"
): number => {
  if (edge === "selected") {
    const idx = items.findIndex((o) => !o.disabled && selectedValues.includes(o.value));
    if (idx >= 0) return idx;
  }
  return nextActiveIndex(-1, edge === "last" ? "last" : "first", items);
};

/**
 * Typeahead (select sin búsqueda): índice de la próxima opción cuyo label empieza con el buffer.
 * Con un solo carácter cicla desde la siguiente a `from`; con más, extiende el prefijo desde la actual.
 */
export const findTypeaheadIndex = (
  items: readonly KapiuaraSelectOption<unknown>[],
  buffer: string,
  from: number
): number => {
  const q = normalizeText(buffer);
  const count = items.length;
  if (!q || count === 0) return -1;
  const start = q.length === 1 ? from + 1 : Math.max(from, 0);
  for (let n = 0; n < count; n++) {
    const index = (((start + n) % count) + count) % count;
    const opt = items[index];
    if (opt && !opt.disabled && normalizeText(opt.label).startsWith(q)) return index;
  }
  return -1;
};

export type IndexedOption<T> = { option: KapiuaraSelectOption<T>; index: number };
export type IndexedRow<T> =
  | { kind: "option"; key: string; item: IndexedOption<T> }
  | { kind: "group"; key: string; label: string; items: IndexedOption<T>[] };

/** Asigna a cada opción su índice en la lista aplanada, conservando la estructura de grupos para renderizar. */
export const indexEntries = <T>(entries: readonly KapiuaraSelectEntry<T>[]): IndexedRow<T>[] => {
  let index = 0;
  return entries.map((entry, i) => {
    if (isGroup(entry)) {
      const items = entry.options.map((option) => ({ option, index: index++ }));
      return { kind: "group", key: `g${i}-${entry.label}`, label: entry.label, items };
    }
    return { kind: "option", key: `o${i}-${entry.value}`, item: { option: entry, index: index++ } };
  });
};

export type MenuPlacement = { top: number; left: number; width: number; placement: "bottom" | "top" };

/** Opciones del motor para el menú del select: abajo, ancho del control, sin acotar en horizontal. */
export const SELECT_MENU_PLACEMENT = {
  side: "bottom",
  align: "start",
  shift: false,
  width: "anchor"
} as const;

/**
 * Posición del menú (coordenadas de viewport): debajo del control; si no entra y arriba hay más lugar,
 * se abre hacia arriba. Wrapper de `placePopover`.
 */
export const placeMenu = (
  rect: { top: number; bottom: number; left: number; width: number },
  menuHeight: number,
  viewportHeight: number,
  gap = 6
): MenuPlacement => {
  const anchor = { ...rect, right: rect.left + rect.width, height: rect.bottom - rect.top };
  const p = placePopover(
    anchor,
    { width: 0, height: menuHeight },
    { width: Number.POSITIVE_INFINITY, height: viewportHeight },
    { ...SELECT_MENU_PLACEMENT, offset: gap }
  );
  return { top: p.top, left: p.left, width: p.width ?? 0, placement: p.side === "top" ? "top" : "bottom" };
};
