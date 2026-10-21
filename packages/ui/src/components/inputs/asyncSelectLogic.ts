/** Lógica pura de CapySelect async / creatable: caché de opciones conocidas, opción "Crear" y secuencia de pedidos. */
import { createRequestTracker } from "./autocompleteLogic";
import {
  flattenOptions,
  normalizeText,
  normalizeValue,
  toggleValue,
  type CapySelectEntry,
  type CapySelectOption,
  type CapySelectValue
} from "./selectLogic";

/** Opciones conocidas por valor: así los seleccionados conservan su label aunque salgan de la lista. */
export type CapyKnownOptions<T = unknown> = ReadonlyMap<string, CapySelectOption<T>>;

const sameOption = <T>(a: CapySelectOption<T>, b: CapySelectOption<T>): boolean =>
  a === b || (a.label === b.label && a.disabled === b.disabled && a.data === b.data);

/**
 * Suma las opciones de `entries` (aplanando grupos) a la caché; la versión nueva de un valor reemplaza a la
 * anterior. Sin cambios devuelve el mismo `Map` (un `setState` con él no re-renderiza).
 */
export const mergeKnownOptions = <T>(
  known: CapyKnownOptions<T>,
  entries: readonly CapySelectEntry<T>[]
): CapyKnownOptions<T> => {
  let next: Map<string, CapySelectOption<T>> | null = null;
  for (const option of flattenOptions(entries)) {
    const existing = (next ?? known).get(option.value);
    if (existing && sameOption(existing, option)) continue;
    next ??= new Map(known);
    next.set(option.value, option);
  }
  return next ?? known;
};

/** Opciones seleccionadas resueltas desde la caché, en el orden del valor (los valores desconocidos se omiten). */
export const selectedFromKnown = <T>(
  known: CapyKnownOptions<T>,
  value: CapySelectValue | undefined
): CapySelectOption<T>[] => {
  const result: CapySelectOption<T>[] = [];
  for (const v of normalizeValue(value, true) as string[]) {
    const option = known.get(v);
    if (option) result.push(option);
  }
  return result;
};

/**
 * Ofrecer "Crear …": la búsqueda (sin espacios de borde) no está vacía y ninguna opción visible tiene
 * exactamente ese label (sin distinguir mayúsculas ni acentos).
 */
export const showCreateOption = <T>(entries: readonly CapySelectEntry<T>[], query: string): boolean => {
  const q = normalizeText(query.trim());
  if (!q) return false;
  return !flattenOptions(entries).some((option) => normalizeText(option.label.trim()) === q);
};

/** Valor tras crear una opción: simple → la creada; múltiple → se agrega (nunca se quita si ya estaba). */
export const withCreated = (
  value: CapySelectValue | undefined,
  createdValue: string,
  multiple: boolean
): CapySelectValue => {
  if (multiple && (normalizeValue(value, true) as string[]).includes(createdValue)) {
    return normalizeValue(value, true);
  }
  return toggleValue(value, createdValue, multiple);
};

export type CapyLoadRequest = {
  /** Señal para cancelar el pedido (se aborta al empezar otro, al cerrar o al desmontar). */
  signal: AbortSignal;
  /** Si el pedido sigue siendo el último y no se abortó: solo entonces puede escribir resultados. */
  isCurrent: () => boolean;
};

export type CapyLoadSequencer = {
  /** Empieza un pedido: aborta el anterior y lo vuelve viejo. */
  start: () => CapyLoadRequest;
  /** Aborta el pedido en curso sin empezar otro. */
  cancel: () => void;
};

/** Secuencia de cargas: un `AbortController` por pedido más el guardia de respuestas fuera de orden. */
export const createLoadSequencer = (): CapyLoadSequencer => {
  const tracker = createRequestTracker();
  let controller: AbortController | null = null;
  return {
    start: () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const id = tracker.next();
      return { signal: current.signal, isCurrent: () => tracker.isCurrent(id) && !current.signal.aborted };
    },
    cancel: () => {
      controller?.abort();
      controller = null;
      tracker.cancel();
    }
  };
};

/** Valor interno de la fila "Crear …" (nunca se emite: elegirla llama a `onCreate`). */
export const CREATE_VALUE = "\u0000capysel-create";

/** Si la opción es la fila "Crear …" agregada por `menuItems`. */
export const isCreateRow = (option: { value: string }): boolean => option.value === CREATE_VALUE;

/**
 * Lista navegable del menú: las opciones aplanadas y, si `canCreate` y `showCreateOption` lo permiten, la fila
 * "Crear …" al final (con índice propio para teclado y `aria-activedescendant`). Única fuente de la regla.
 */
export const menuItems = <T>(
  entries: readonly CapySelectEntry<T>[],
  query: string,
  canCreate: boolean,
  createLabel: string
): CapySelectOption<T>[] => {
  const items = flattenOptions(entries);
  return canCreate && showCreateOption(entries, query)
    ? [...items, { value: CREATE_VALUE, label: createLabel }]
    : items;
};
