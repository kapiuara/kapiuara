/* Los filtros de `KapiColumnPicker`, sin DOM: aplicarlos a las filas y escribirlos en el chip. */
import { foldSearchText } from "../groupSearchLogic";

/** Tipo de una columna: decide qué filtro se ofrece. */
export type KapiColumnPickerType = "text" | "number" | "date" | "options";

/** Cómo compara un filtro de texto. `empty` (las filas sin dato) vale también para números y fechas. */
export type KapiColumnTextOperator =
  "contains" | "equals" | "notEquals" | "startsWith" | "endsWith" | "empty";
/** Filtro de texto. `notEquals` deja pasar las filas sin dato. */
export type KapiColumnTextFilter = { op: KapiColumnTextOperator; value?: string | undefined };
/** Filtro de número: un rango con los dos extremos incluidos, o distinto de `not` (pasan las filas sin dato). */
export type KapiColumnNumberFilter = {
  from?: number | undefined;
  to?: number | undefined;
  not?: number | undefined;
};
/** Filtro de fecha (`YYYY-MM-DD`), con los dos días incluidos. */
export type KapiColumnDateFilter = { from?: string | undefined; to?: string | undefined };
/** Filtro de opciones: pasa la fila que tenga alguna. Una lista vacía no filtra. */
export type KapiColumnOptionsFilter = { values: readonly string[] };

/** El filtro de una columna, según su tipo. */
export type KapiColumnFilter =
  KapiColumnTextFilter | KapiColumnNumberFilter | KapiColumnDateFilter | KapiColumnOptionsFilter;

/** Una opción de una columna `options`. */
export type KapiColumnPickerOption = {
  /** Valor en los datos, como texto. */
  value: string;
  /** Nombre visible. */
  label: string;
};

/** Una columna que se puede elegir. */
export type KapiColumnPickerColumn = {
  /** Clave del campo en cada fila. */
  key: string;
  /** Nombre visible. */
  label: string;
  /** Tipo: decide el filtro. */
  type: KapiColumnPickerType;
  /** Opciones, con `type: "options"`. */
  options?: readonly KapiColumnPickerOption[] | undefined;
};

/** Una columna elegida, en su orden, con su filtro si tiene. */
export type KapiColumnPickerItem = {
  /** Clave de la columna. */
  key: string;
  /** Filtro de la columna; sin él, no filtra. */
  filter?: KapiColumnFilter | undefined;
};

const text = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
const fold = (value: unknown): string => foldSearchText(text(value).trim());

/** El día de un valor, `YYYY-MM-DD`: un texto ISO da su parte de fecha; un `Date`, su día local. */
export const toIsoDay = (value: unknown): string | null => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const pad = (n: number, size = 2) => String(n).padStart(size, "0");
    return `${pad(value.getFullYear(), 4)}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  return /^\d{4}-\d{2}-\d{2}/.exec(text(value))?.[0] ?? null;
};

/** La fecha local de un `YYYY-MM-DD`, o `null` si no lo es. */
export const fromIsoDay = (value: unknown): Date | null => {
  const day = toIsoDay(value);
  if (!day) return null;
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};

type Test = (value: unknown) => boolean;

const TEXT_TESTS: Record<
  Exclude<KapiColumnTextOperator, "empty">,
  (have: string, wanted: string) => boolean
> = {
  contains: (have, wanted) => have.includes(wanted),
  equals: (have, wanted) => have === wanted,
  notEquals: (have, wanted) => have !== wanted,
  startsWith: (have, wanted) => have.startsWith(wanted),
  endsWith: (have, wanted) => have.endsWith(wanted)
};

/** La comprobación de un filtro, o `null` si no filtra nada (vacío o de otro tipo de columna). */
export const columnFilterTest = (type: KapiColumnPickerType, filter?: KapiColumnFilter): Test | null => {
  if (!filter) return null;
  if (type === "options") {
    if (!("values" in filter) || filter.values.length === 0) return null;
    const chosen = new Set(filter.values);
    return (v) => (Array.isArray(v) ? v.some((one) => chosen.has(text(one))) : chosen.has(text(v)));
  }
  if ("op" in filter && filter.op === "empty") return (v) => fold(v) === "";
  if (type === "text") {
    if (!("op" in filter)) return null;
    const wanted = fold(filter.value);
    if (wanted === "") return null;
    // Un operador desconocido (un enlace de otra versión) no filtra.
    const compare = Object.hasOwn(TEXT_TESTS, filter.op)
      ? TEXT_TESTS[filter.op as keyof typeof TEXT_TESTS]
      : undefined;
    return compare ? (v) => compare(fold(v), wanted) : null;
  }
  if ("op" in filter || "values" in filter) return null;
  const { from, to } = filter;
  if (type === "number") {
    const not = "not" in filter ? filter.not : undefined;
    if (typeof not === "number") return (v) => text(v).trim() === "" || Number(v) !== not;
    const low = typeof from === "number" ? from : -Infinity;
    const high = typeof to === "number" ? to : Infinity;
    if (low === -Infinity && high === Infinity) return null;
    return (v) => {
      const n = text(v).trim() === "" ? NaN : Number(v);
      return n >= low && n <= high;
    };
  }
  const first = toIsoDay(from);
  const last = toIsoDay(to);
  if (!first && !last) return null;
  return (v) => {
    const day = toIsoDay(v);
    return day !== null && (!first || day >= first) && (!last || day <= last);
  };
};

/**
 * Las filas que pasan todos los filtros puestos en `KapiColumnPicker`. El texto ignora mayúsculas y
 * acentos, y un número o una fecha sin dato no pasan un rango. Una columna que no existe no filtra.
 */
export const applyColumnFilters = <T extends object>(
  rows: readonly T[],
  value: readonly KapiColumnPickerItem[],
  columns: readonly KapiColumnPickerColumn[]
): T[] => {
  const types = new Map(columns.map((c) => [c.key, c.type]));
  const tests = value.flatMap(({ key, filter }) => {
    const type = types.get(key);
    const test = type && columnFilterTest(type, filter);
    return test ? [{ key, test }] : [];
  });
  return rows.filter((row) => tests.every(({ key, test }) => test((row as Record<string, unknown>)[key])));
};

/** Mueve una columna a un lugar, que cuenta sin ella. */
export const moveColumnItem = (
  items: readonly KapiColumnPickerItem[],
  key: string,
  index: number
): KapiColumnPickerItem[] => {
  const item = items.find((i) => i.key === key);
  if (!item) return [...items];
  const rest = items.filter((i) => i !== item);
  return [...rest.slice(0, index), item, ...rest.slice(index)];
};

/** Las columnas elegidas que existen, sin repetir. */
export const cleanColumnItems = (
  items: readonly KapiColumnPickerItem[],
  columns: readonly KapiColumnPickerColumn[]
): KapiColumnPickerItem[] => {
  const left = new Set(columns.map((c) => c.key));
  return items.filter((i) => left.delete(i.key));
};
