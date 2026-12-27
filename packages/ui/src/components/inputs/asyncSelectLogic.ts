/** Lógica pura de KapiSelect async / creatable: caché de opciones conocidas, opción "Crear" y secuencia de pedidos. */
import { createRequestTracker } from "./autocompleteLogic";
import {
  flattenOptions,
  normalizeText,
  normalizeValue,
  toggleValue,
  type KapiSelectEntry,
  type KapiSelectOption,
  type KapiSelectPrimitive,
  type KapiSelectValue,
  type KapiSelectValueInput
} from "./selectLogic";

/** Opciones conocidas por valor: así los seleccionados conservan su label aunque salgan de la lista. */
export type KapiKnownOptions<T = unknown, V extends KapiSelectPrimitive = string> = ReadonlyMap<
  V,
  KapiSelectOption<T, V>
>;

const sameOption = <T, V extends KapiSelectPrimitive = string>(
  a: KapiSelectOption<T, V>,
  b: KapiSelectOption<T, V>
): boolean => a === b || (a.label === b.label && a.disabled === b.disabled && a.data === b.data);

/**
 * Suma las opciones de `entries` (aplanando grupos) a la caché; la versión nueva de un valor reemplaza a la
 * anterior. Sin cambios devuelve el mismo `Map` (un `setState` con él no re-renderiza).
 */
export const mergeKnownOptions = <T, V extends KapiSelectPrimitive = string>(
  known: KapiKnownOptions<T, V>,
  entries: readonly KapiSelectEntry<T, V>[]
): KapiKnownOptions<T, V> => {
  let next: Map<V, KapiSelectOption<T, V>> | null = null;
  for (const option of flattenOptions(entries)) {
    const existing = (next ?? known).get(option.value);
    if (existing && sameOption(existing, option)) continue;
    next ??= new Map(known);
    next.set(option.value, option);
  }
  return next ?? known;
};

/** Opciones seleccionadas resueltas desde la caché, en el orden del valor (los valores desconocidos se omiten). */
export const selectedFromKnown = <T, V extends KapiSelectPrimitive = string>(
  known: KapiKnownOptions<T, V>,
  value: KapiSelectValueInput<V> | undefined
): KapiSelectOption<T, V>[] => {
  const result: KapiSelectOption<T, V>[] = [];
  for (const v of normalizeValue(value, true) as readonly V[]) {
    const option = known.get(v);
    if (option) result.push(option);
  }
  return result;
};

/**
 * Ofrecer "Crear …": la búsqueda (sin espacios de borde) no está vacía y ninguna opción visible tiene
 * exactamente ese label (sin distinguir mayúsculas ni acentos).
 */
export const showCreateOption = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[],
  query: string
): boolean => {
  const q = normalizeText(query.trim());
  if (!q) return false;
  return !flattenOptions(entries).some((option) => normalizeText(option.label.trim()) === q);
};

/**
 * Valor tras crear una opción: simple → la creada; múltiple → se agrega (nunca se quita si ya estaba).
 * Si ya estaba devuelve una copia: el resultado se emite por `onChange` como arreglo mutable, y el de
 * entrada puede ser el `as const` del consumidor.
 */
export const withCreated = <V extends KapiSelectPrimitive = string>(
  value: KapiSelectValueInput<V> | undefined,
  createdValue: V,
  multiple: boolean
): KapiSelectValue<V> => {
  if (multiple && (normalizeValue(value, true) as readonly V[]).includes(createdValue)) {
    return [...(normalizeValue(value, true) as readonly V[])];
  }
  return toggleValue(value, createdValue, multiple);
};

export type KapiLoadRequest = {
  /** Señal para cancelar el pedido (se aborta al empezar otro, al cerrar o al desmontar). */
  signal: AbortSignal;
  /** Si el pedido sigue siendo el último y no se abortó: solo entonces puede escribir resultados. */
  isCurrent: () => boolean;
};

export type KapiLoadSequencer = {
  /** Empieza un pedido: aborta el anterior y lo vuelve viejo. */
  start: () => KapiLoadRequest;
  /** Aborta el pedido en curso sin empezar otro. */
  cancel: () => void;
};

/** Secuencia de cargas: un `AbortController` por pedido más el guardia de respuestas fuera de orden. */
export const createLoadSequencer = (): KapiLoadSequencer => {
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
export const CREATE_VALUE = "\u0000kapisel-create";

/** Si la opción es la fila "Crear …" agregada por `menuItems`. */
export const isCreateRow = (option: { value: KapiSelectPrimitive }): boolean => option.value === CREATE_VALUE;

/**
 * Lista navegable del menú: las opciones aplanadas y, si `canCreate` y `showCreateOption` lo permiten, la fila
 * "Crear …" al final (con índice propio para teclado y `aria-activedescendant`). Única fuente de la regla.
 */
export const menuItems = <T, V extends KapiSelectPrimitive = string>(
  entries: readonly KapiSelectEntry<T, V>[],
  query: string,
  canCreate: boolean,
  createLabel: string
): KapiSelectOption<T, V | string>[] => {
  const items: KapiSelectOption<T, V | string>[] = flattenOptions(entries);
  return canCreate && showCreateOption(entries, query)
    ? [...items, { value: CREATE_VALUE, label: createLabel }]
    : items;
};
