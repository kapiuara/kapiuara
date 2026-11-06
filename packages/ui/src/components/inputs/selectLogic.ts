/** Lógica pura de KapiSelect: aplanado, filtro, navegación por teclado, valor y posicionamiento del menú. */
import {
  enabledIndexes,
  findTypeaheadMatch,
  nextEnabledIndex,
  normalizeText
} from "../overlays/menuKeyboardLogic";

export type KapiSelectOption<T = unknown> = {
  value: string;
  label: string;
  disabled?: boolean;
  data?: T;
};
export type KapiSelectGroup<T = unknown> = { label: string; options: KapiSelectOption<T>[] };
export type KapiSelectEntry<T = unknown> = KapiSelectOption<T> | KapiSelectGroup<T>;

/** Valor público del select: `string` (simple), `string[]` (múltiple) o `null` (vacío). */
export type KapiSelectValue = string | string[] | null;

export const isGroup = <T>(entry: KapiSelectEntry<T>): entry is KapiSelectGroup<T> =>
  "options" in entry && Array.isArray(entry.options);

/** Minúsculas + sin diacríticos: "jose" matchea "José" (el de `menuKeyboardLogic`). */
export { normalizeText };

/** Aplana grupos en una lista de opciones (orden visual = orden de navegación por teclado). */
export const flattenOptions = <T>(entries: readonly KapiSelectEntry<T>[]): KapiSelectOption<T>[] =>
  entries.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));

/**
 * Filtra por label (sin distinguir mayúsculas ni acentos). Los grupos conservan solo las opciones que
 * matchean y se descartan si quedan vacíos. Query vacía = sin filtro.
 */
export const filterOptions = <T>(
  entries: readonly KapiSelectEntry<T>[],
  query: string
): KapiSelectEntry<T>[] => {
  const q = normalizeText(query.trim());
  if (!q) return [...entries];
  const matches = (opt: KapiSelectOption<T>) => normalizeText(opt.label).includes(q);
  const result: KapiSelectEntry<T>[] = [];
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
export const nextActiveIndex = (current: number, dir: ActiveDirection, items: readonly Navigable[]): number =>
  nextEnabledIndex(
    current,
    dir,
    enabledIndexes(items.length, (i) => items[i]?.disabled === true),
    "position"
  );

/** Normaliza el valor al modo del select: múltiple → `string[]`, simple → `string | null`. */
export const normalizeValue = (value: KapiSelectValue | undefined, multiple: boolean): KapiSelectValue => {
  if (multiple) {
    if (Array.isArray(value)) return value;
    return value == null ? [] : [value];
  }
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
};

/** Valor resultante de elegir una opción: simple → la opción; múltiple → la agrega o la quita. */
export const toggleValue = (
  value: KapiSelectValue | undefined,
  optionValue: string,
  multiple: boolean
): KapiSelectValue => {
  if (!multiple) return optionValue;
  const current = normalizeValue(value, true) as string[];
  return current.includes(optionValue) ? current.filter((v) => v !== optionValue) : [...current, optionValue];
};

/** Opciones seleccionadas, en el orden del valor (así los chips respetan el orden de selección). */
export const selectedOptions = <T>(
  entries: readonly KapiSelectEntry<T>[],
  value: KapiSelectValue | undefined
): KapiSelectOption<T>[] => {
  const wanted = normalizeValue(value, true) as string[];
  const flat = flattenOptions(entries);
  const result: KapiSelectOption<T>[] = [];
  for (const v of wanted) {
    const opt = flat.find((o) => o.value === v);
    if (opt) result.push(opt);
  }
  return result;
};

/**
 * `selected` con una opción de respaldo (label = valor) por cada valor que no tiene opción conocida,
 * en el orden del valor: el control no se ve vacío mientras el formulario envía ese valor. La cadena
 * vacía no cuenta como valor. Con todos los valores conocidos devuelve la misma lista.
 */
export const withUnknownValues = <T>(
  selected: KapiSelectOption<T>[],
  value: KapiSelectValue | undefined
): KapiSelectOption<T>[] => {
  const wanted = normalizeValue(value, true) as string[];
  if (selected.length === wanted.length) return selected;
  const known = new Map(selected.map((option) => [option.value, option]));
  const result: KapiSelectOption<T>[] = [];
  for (const v of wanted) {
    const option = known.get(v);
    // La cadena vacía es «sin valor» (`useState("")`, `defaultValues` de un formulario): no se inventa
    // una opción para ella, y el control sigue mostrando el placeholder.
    if (option) result.push(option);
    else if (v !== "") result.push({ value: v, label: v });
  }
  return result.length === selected.length ? selected : result;
};

/** Texto del valor para lectores de pantalla / vista simple: labels unidos o el placeholder. */
export const displayLabel = (selected: readonly { label: string }[], placeholder: string): string =>
  selected.length > 0 ? selected.map((o) => o.label).join(", ") : placeholder;

/** Índice activo al abrir el menú: la primera seleccionada habilitada, o el borde pedido. */
export const initialActiveIndex = (
  items: readonly KapiSelectOption<unknown>[],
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
  items: readonly KapiSelectOption<unknown>[],
  buffer: string,
  from: number
): number =>
  findTypeaheadMatch(items.length, (i) => items[i]!.label, from, buffer, {
    isDisabled: (i) => items[i]?.disabled === true
  });

export type IndexedOption<T> = { option: KapiSelectOption<T>; index: number };
export type IndexedRow<T> =
  | { kind: "option"; key: string; item: IndexedOption<T> }
  | { kind: "group"; key: string; label: string; items: IndexedOption<T>[] };

/** Asigna a cada opción su índice en la lista aplanada, conservando la estructura de grupos para renderizar. */
export const indexEntries = <T>(entries: readonly KapiSelectEntry<T>[]): IndexedRow<T>[] => {
  let index = 0;
  return entries.map((entry, i) => {
    if (isGroup(entry)) {
      const items = entry.options.map((option) => ({ option, index: index++ }));
      return { kind: "group", key: `g${i}-${entry.label}`, label: entry.label, items };
    }
    return { kind: "option", key: `o${i}-${entry.value}`, item: { option: entry, index: index++ } };
  });
};

/** Fila plana del menú virtual: el título de un grupo o una opción (con el grupo al que pertenece). */
export type KapiSelectMenuRow<T> =
  | { kind: "header"; key: string; group: { key: string; label: string } }
  | { kind: "option"; key: string; item: IndexedOption<T>; group: { key: string; label: string } | null };

/**
 * Aplana las filas indexadas (y la de "Crear …", última) para virtualizar el menú: cada título de grupo y
 * cada opción es una fila medible. `rowOf[i]` es la fila de la opción `i` de la lista navegable.
 */
export const flattenMenuRows = <T>(
  rows: readonly IndexedRow<T>[],
  createRow: KapiSelectOption<T> | null,
  createIndex: number
): { rows: KapiSelectMenuRow<T>[]; rowOf: number[] } => {
  const out: KapiSelectMenuRow<T>[] = [];
  const rowOf: number[] = [];
  const push = (item: IndexedOption<T>, group: { key: string; label: string } | null) => {
    rowOf[item.index] = out.length;
    out.push({ kind: "option", key: `${group ? `${group.key}/` : ""}${item.option.value}`, item, group });
  };
  rows.forEach((row) => {
    if (row.kind === "option") {
      push(row.item, null);
      return;
    }
    const group = { key: row.key, label: row.label };
    out.push({ kind: "header", key: `${row.key}/#`, group });
    row.items.forEach((item) => push(item, group));
  });
  if (createRow) push({ option: createRow, index: createIndex }, null);
  return { rows: out, rowOf };
};

/** Opciones del motor para el menú del select: abajo, ancho del control, sin acotar en horizontal. */
export const SELECT_MENU_PLACEMENT = {
  side: "bottom",
  align: "start",
  shift: false,
  width: "anchor"
} as const;

/**
 * Reparte `label` entre el rótulo del chip y la etiqueta del campo. `chipLabel` es el rótulo canónico;
 * en modo chip, un `label` sin `chipLabel` sigue siendo el rótulo (alias deprecado) y no envuelve en
 * campo. Fuera del chip, `label` es siempre la etiqueta del `KapiField` propio.
 */
export const resolveChipLabel = <L>({
  chip,
  chipLabel,
  label
}: {
  chip: boolean;
  chipLabel?: string | undefined;
  label?: L | undefined;
}): { chipLabel: string | undefined; fieldLabel: L | undefined } => {
  if (!chip) return { chipLabel: undefined, fieldLabel: label };
  if (chipLabel !== undefined) return { chipLabel, fieldLabel: label };
  return { chipLabel: typeof label === "string" ? label : undefined, fieldLabel: undefined };
};
