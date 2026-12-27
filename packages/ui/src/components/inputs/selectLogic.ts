/** Lógica pura de KapiSelect: aplanado, filtro, navegación por teclado, valor y posicionamiento del menú. */
import {
  enabledIndexes,
  findTypeaheadMatch,
  nextEnabledIndex,
  normalizeText
} from "../overlays/menuKeyboardLogic";

/** Lo que puede valer una opción. Se compara por igualdad estricta: `1` y `"1"` son dos valores distintos. */
export type KapiSelectPrimitive = string | number | boolean;

export type KapiSelectOption<T = unknown, V extends KapiSelectPrimitive = string> = {
  value: V;
  label: string;
  disabled?: boolean | undefined;
  data?: T | undefined;
};
export type KapiSelectGroup<T = unknown, V extends KapiSelectPrimitive = string> = {
  label: string;
  options: KapiSelectOption<T, V>[];
};
export type KapiSelectEntry<T = unknown, V extends KapiSelectPrimitive = string> =
  KapiSelectOption<T, V> | KapiSelectGroup<T, V>;

/** Valor público del select: uno (simple), un arreglo (múltiple) o `null` (vacío). */
export type KapiSelectValue<V extends KapiSelectPrimitive = string> = V | V[] | null;
/**
 * El valor tal como entra por las props: el arreglo puede ser de sólo lectura (`as const`). Nada lo
 * muta; lo que se emite por `onChange` es siempre un `KapiSelectValue` (arreglo nuevo y mutable).
 */
export type KapiSelectValueInput<V extends KapiSelectPrimitive = string> = V | readonly V[] | null;

/** Un valor como texto único, para una `key`: `1` y `"1"` no chocan. */
export const selectValueKey = (value: KapiSelectPrimitive): string =>
  typeof value === "string" ? value : `\u0000${typeof value}:${value}`;

export const isGroup = <T, V extends KapiSelectPrimitive = string>(
  entry: KapiSelectEntry<T, V>
): entry is KapiSelectGroup<T, V> => "options" in entry && Array.isArray(entry.options);

/** Minúsculas + sin diacríticos: "jose" matchea "José" (el de `menuKeyboardLogic`). */
export { normalizeText };

/** Aplana grupos en una lista de opciones (orden visual = orden de navegación por teclado). */
export const flattenOptions = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[]
): KapiSelectOption<T, V>[] => entries.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));

/**
 * Filtra por label (sin distinguir mayúsculas ni acentos). Los grupos conservan solo las opciones que
 * matchean y se descartan si quedan vacíos. Query vacía = sin filtro.
 */
export const filterOptions = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[],
  query: string
): KapiSelectEntry<T, V>[] => {
  const q = normalizeText(query.trim());
  if (!q) return [...entries];
  const matches = (opt: KapiSelectOption<T, V>) => normalizeText(opt.label).includes(q);
  const result: KapiSelectEntry<T, V>[] = [];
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

type Navigable = { disabled?: boolean | undefined };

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

/** Normaliza el valor al modo del select: múltiple → arreglo, simple → el valor o `null`. */
export const normalizeValue = <V extends KapiSelectPrimitive = string>(
  value: KapiSelectValueInput<V> | undefined,
  multiple: boolean
): KapiSelectValueInput<V> => {
  if (multiple) {
    if (Array.isArray(value)) return value;
    // `Array.isArray` no descarta un `readonly V[]` en la rama falsa: acá ya es un valor.
    return value == null ? [] : [value as V];
  }
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
};

/** Valor resultante de elegir una opción: simple → la opción; múltiple → la agrega o la quita. */
export const toggleValue = <V extends KapiSelectPrimitive = string>(
  value: KapiSelectValueInput<V> | undefined,
  optionValue: V,
  multiple: boolean
): KapiSelectValue<V> => {
  if (!multiple) return optionValue;
  const current = normalizeValue(value, true) as readonly V[];
  return current.includes(optionValue) ? current.filter((v) => v !== optionValue) : [...current, optionValue];
};

/** Opciones seleccionadas, en el orden del valor (así los chips respetan el orden de selección). */
export const selectedOptions = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[],
  value: KapiSelectValueInput<V> | undefined
): KapiSelectOption<T, V>[] => {
  const wanted = normalizeValue(value, true) as readonly V[];
  if (wanted.length === 0) return [];
  // Índice por valor armado una vez (no un `find` por cada valor: con miles de opciones y de
  // seleccionadas era cuadrático). Con valores repetidos gana la primera opción, como `find`.
  const byValue = new Map<V, KapiSelectOption<T, V>>();
  for (const option of flattenOptions(entries)) {
    if (!byValue.has(option.value)) byValue.set(option.value, option);
  }
  const result: KapiSelectOption<T, V>[] = [];
  for (const v of wanted) {
    const opt = byValue.get(v);
    if (opt) result.push(opt);
  }
  return result;
};

/**
 * `selected` con una opción de respaldo (label = valor) por cada valor que no tiene opción conocida,
 * en el orden del valor: el control no se ve vacío mientras el formulario envía ese valor. La cadena
 * vacía no cuenta como valor. Con todos los valores conocidos devuelve la misma lista.
 */
export const withUnknownValues = <T, V extends KapiSelectPrimitive = string>(
  selected: KapiSelectOption<T, V>[],
  value: KapiSelectValueInput<V> | undefined
): KapiSelectOption<T, V>[] => {
  const wanted = normalizeValue(value, true) as readonly V[];
  if (selected.length === wanted.length) return selected;
  const known = new Map(selected.map((option) => [option.value, option]));
  const result: KapiSelectOption<T, V>[] = [];
  for (const v of wanted) {
    const option = known.get(v);
    // La cadena vacía es «sin valor» (`useState("")`, `defaultValues` de un formulario): no se inventa
    // una opción para ella, y el control sigue mostrando el placeholder.
    if (option) result.push(option);
    else if (v !== "") result.push({ value: v, label: String(v) });
  }
  return result.length === selected.length ? selected : result;
};

/** `selectedOption` como lista: acepta una opción, varias o nada. */
export const toOptionList = <T, V extends KapiSelectPrimitive = string>(
  option: KapiSelectOption<T, V> | readonly KapiSelectOption<T, V>[] | null | undefined
): readonly KapiSelectOption<T, V>[] => {
  if (option == null) return [];
  // `Array.isArray` no estrecha un arreglo de sólo lectura en la rama falsa.
  return Array.isArray(option)
    ? (option as readonly KapiSelectOption<T, V>[])
    : [option as KapiSelectOption<T, V>];
};

/**
 * `selected` completado con las opciones que entrega la app (`selectedOption`) para los valores que
 * no tienen opción conocida, en el orden del valor. Una opción conocida (de la lista o ya cargada)
 * gana sobre la entregada, y una entregada que no es parte del valor se ignora. Sin nada que
 * completar devuelve la misma lista.
 */
export const withSelectedOptions = <T, V extends KapiSelectPrimitive = string>(
  selected: KapiSelectOption<T, V>[],
  value: KapiSelectValueInput<V> | undefined,
  supplied: readonly KapiSelectOption<T, V>[]
): KapiSelectOption<T, V>[] => {
  if (supplied.length === 0) return selected;
  const wanted = normalizeValue(value, true) as readonly V[];
  if (selected.length === wanted.length) return selected;
  const known = new Map(selected.map((option) => [option.value, option]));
  const extra = new Map<V, KapiSelectOption<T, V>>();
  for (const option of supplied) {
    if (!extra.has(option.value)) extra.set(option.value, option);
  }
  const result: KapiSelectOption<T, V>[] = [];
  for (const v of wanted) {
    const option = known.get(v) ?? extra.get(v);
    if (option) result.push(option);
  }
  return result.length === selected.length ? selected : result;
};

/** Texto del valor para lectores de pantalla / vista simple: labels unidos o el placeholder. */
export const displayLabel = (selected: readonly { label: string }[], placeholder: string): string =>
  selected.length > 0 ? selected.map((o) => o.label).join(", ") : placeholder;

/** Índice activo al abrir el menú: la primera seleccionada habilitada, o el borde pedido. */
export const initialActiveIndex = (
  items: readonly KapiSelectOption<unknown, KapiSelectPrimitive>[],
  selectedValues: readonly KapiSelectPrimitive[],
  edge: "selected" | "first" | "last" = "selected"
): number => {
  if (edge === "selected" && selectedValues.length > 0) {
    // Conjunto armado una vez: `includes` por opción era opciones × seleccionadas.
    const wanted = new Set(selectedValues);
    const idx = items.findIndex((o) => !o.disabled && wanted.has(o.value));
    if (idx >= 0) return idx;
  }
  return nextActiveIndex(-1, edge === "last" ? "last" : "first", items);
};

/**
 * Typeahead (select sin búsqueda): índice de la próxima opción cuyo label empieza con el buffer.
 * Con un solo carácter cicla desde la siguiente a `from`; con más, extiende el prefijo desde la actual.
 */
export const findTypeaheadIndex = (
  items: readonly KapiSelectOption<unknown, KapiSelectPrimitive>[],
  buffer: string,
  from: number
): number =>
  findTypeaheadMatch(items.length, (i) => items[i]!.label, from, buffer, {
    isDisabled: (i) => items[i]?.disabled === true
  });

export type IndexedOption<T, V extends KapiSelectPrimitive = string> = {
  option: KapiSelectOption<T, V>;
  index: number;
};
export type IndexedRow<T, V extends KapiSelectPrimitive = string> =
  | { kind: "option"; key: string; item: IndexedOption<T, V> }
  | { kind: "group"; key: string; label: string; items: IndexedOption<T, V>[] };

/** Asigna a cada opción su índice en la lista aplanada, conservando la estructura de grupos para renderizar. */
export const indexEntries = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[]
): IndexedRow<T, V>[] => {
  let index = 0;
  return entries.map((entry, i) => {
    if (isGroup(entry)) {
      const items = entry.options.map((option) => ({ option, index: index++ }));
      return { kind: "group", key: `g${i}-${entry.label}`, label: entry.label, items };
    }
    return {
      kind: "option",
      key: `o${i}-${selectValueKey(entry.value)}`,
      item: { option: entry, index: index++ }
    };
  });
};

/** Fila plana del menú virtual: el título de un grupo o una opción (con el grupo al que pertenece). */
export type KapiSelectMenuRow<T, V extends KapiSelectPrimitive = string> =
  | { kind: "header"; key: string; group: { key: string; label: string } }
  | { kind: "option"; key: string; item: IndexedOption<T, V>; group: { key: string; label: string } | null };

/**
 * Aplana las filas indexadas (y la de "Crear …", última) para virtualizar el menú: cada título de grupo y
 * cada opción es una fila medible. `rowOf[i]` es la fila de la opción `i` de la lista navegable.
 */
export const flattenMenuRows = <T, V extends KapiSelectPrimitive = string>(
  rows: readonly IndexedRow<T, V>[],
  createRow: KapiSelectOption<T, V> | null,
  createIndex: number
): { rows: KapiSelectMenuRow<T, V>[]; rowOf: number[] } => {
  const out: KapiSelectMenuRow<T, V>[] = [];
  const rowOf: number[] = [];
  const push = (item: IndexedOption<T, V>, group: { key: string; label: string } | null) => {
    rowOf[item.index] = out.length;
    out.push({
      kind: "option",
      key: `${group ? `${group.key}/` : ""}${selectValueKey(item.option.value)}`,
      item,
      group
    });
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

/**
 * Cantidad de filas del menú (opciones a la vista, con "Crear …") a partir de la cual se virtualiza solo,
 * sin la prop `virtual`. Hasta este número el menú monta todas las opciones, como siempre.
 */
export const SELECT_AUTO_VIRTUAL_THRESHOLD = 200;

/**
 * Si el menú se dibuja virtual. La prop explícita gana siempre (`true` o `false`); sin ella se activa
 * solo por encima de `SELECT_AUTO_VIRTUAL_THRESHOLD`, y únicamente donde el menú virtual es equivalente
 * a la lista completa. No lo es, y entonces se queda con la lista completa, cuando:
 *
 * - `contentSized`: el menú toma el ancho de sus opciones (`variant="chip"` o dentro de un
 *   `KapiInputGroup`, `min-width: max-content`). Con sólo una ventana montada, el ancho cambiaría al scrollear.
 * - `customRows`: las filas las dibuja `renderOption` y su alto no se conoce de antemano. El motor las
 *   mide, pero hasta medirlas el alto total es una estimación (la barra de scroll se corre al arrastrarla).
 */
export const resolveVirtualMenu = ({
  virtual,
  count,
  contentSized = false,
  customRows = false
}: {
  /** La prop `virtual` tal como llegó. */
  virtual: boolean | undefined;
  /** Filas que el menú montaría sin virtualizar. */
  count: number;
  contentSized?: boolean | undefined;
  customRows?: boolean | undefined;
}): boolean => virtual ?? (count > SELECT_AUTO_VIRTUAL_THRESHOLD && !contentSized && !customRows);

/** Opciones del motor para el menú del select: abajo, ancho del control, sin acotar en horizontal. */
export const SELECT_MENU_PLACEMENT = {
  side: "bottom",
  align: "start",
  shift: false,
  width: "anchor"
} as const;

/**
 * Reparte `label` entre el rótulo del chip y la etiqueta del campo.
 *
 * `chipLabel` es el rótulo del chip y `label` la etiqueta del `KapiField`: cada prop hace UNA cosa.
 * Hasta la 0.26.0, en modo chip un `label` sin `chipLabel` caía como rótulo del chip; era un alias y
 * se borró con el resto (la librería no mantiene compatibilidad entre versiones). Nadie lo usaba:
 * medido, todas las llamadas del demo y de los tests ya pasaban `chipLabel`.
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
  return { chipLabel, fieldLabel: label };
};
