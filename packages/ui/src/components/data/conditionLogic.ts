/* Las condiciones de `KapiConditionBuilder`, sin DOM: qué se puede comparar, unirlas y aplicarlas. */
import {
  columnFilterTest,
  toIsoDay,
  type KapiColumnFilter,
  type KapiColumnPickerOption
} from "./columnFilterLogic";

/** Tipo de una columna: decide qué comparaciones se ofrecen y con qué control se escribe el valor. */
export type KapiConditionColumnType = "text" | "number" | "date" | "options" | "boolean";

/** Una columna por la que se puede filtrar. */
export type KapiConditionColumn = {
  /** Clave del campo en cada fila. */
  key: string;
  /** Nombre visible. */
  label: string;
  /** Tipo: decide las comparaciones. */
  type: KapiConditionColumnType;
  /** Opciones, con `type: "options"`. */
  options?: readonly KapiColumnPickerOption[] | undefined;
};

/** Cómo compara una condición. Cada tipo de columna ofrece las suyas. */
export type KapiConditionOperator =
  | "contains"
  | "notContains"
  | "equals"
  | "notEquals"
  | "startsWith"
  | "endsWith"
  | "greater"
  | "atLeast"
  | "less"
  | "atMost"
  | "between"
  | "in"
  | "notIn"
  | "isTrue"
  | "isFalse"
  | "empty"
  | "notEmpty";

/** Una condición: columna, comparación y valor. Es un objeto plano: se puede guardar como JSON. */
export type KapiCondition = {
  /** Identificador estable de la fila. */
  id: string;
  /** Cómo se une con la anterior. Las unidas con `or` forman un grupo, y se cumplen todos los grupos. */
  join: "and" | "or";
  /** Clave de la columna. */
  column: string;
  /** Comparación. */
  op: KapiConditionOperator;
  /** Valor: texto, número o fecha (`YYYY-MM-DD`); con `between`, el primer extremo. */
  value?: string | number | undefined;
  /** El otro extremo de `between`. */
  to?: string | number | undefined;
  /** Los elegidos, con `in` y `notIn`. */
  values?: readonly string[] | undefined;
};

const EMPTINESS = ["empty", "notEmpty"] as const;
const ORDERED = ["greater", "atLeast", "less", "atMost"] as const;

/** Las comparaciones de cada tipo; la primera es la que se ofrece al elegir la columna. */
export const OPERATORS: Record<KapiConditionColumnType, readonly KapiConditionOperator[]> = {
  text: ["contains", "notContains", "equals", "notEquals", "startsWith", "endsWith", ...EMPTINESS],
  number: ["equals", "notEquals", ...ORDERED, "between", ...EMPTINESS],
  date: ["between", "equals", "notEquals", ...ORDERED, ...EMPTINESS],
  options: ["in", "notIn", ...EMPTINESS],
  boolean: ["isTrue", "isFalse", ...EMPTINESS]
};

const NO_VALUE: ReadonlySet<KapiConditionOperator> = new Set(["empty", "notEmpty", "isTrue", "isFalse"]);

/** Con qué control se escribe el valor. */
export const valueKindOf = (
  type: KapiConditionColumnType,
  op: KapiConditionOperator
): "none" | "text" | "number" | "date" | "options" =>
  NO_VALUE.has(op) || type === "boolean" ? "none" : type;

/** Una condición nueva para una columna, con un id que no usa ninguna de las que hay. */
export const newCondition = (
  column: Pick<KapiConditionColumn, "key" | "type">,
  existing: readonly KapiCondition[]
): KapiCondition => {
  const used = existing.map((c) => Number(/^condition-(\d+)$/.exec(c.id)?.[1] ?? 0));
  return {
    id: `condition-${Math.max(0, ...used) + 1}`,
    join: "and",
    column: column.key,
    op: OPERATORS[column.type][0]!
  };
};

type Test = (value: unknown) => boolean;
const not =
  (test: Test): Test =>
  (v) =>
    !test(v);

const isEmpty = columnFilterTest("text", { op: "empty" })!;
const flag = (value: unknown): boolean | null => {
  const word = String(value ?? "").toLowerCase();
  if (word === "true" || word === "1") return true;
  return word === "false" || word === "0" ? false : null;
};

/** Los extremos en orden; si falta uno, queda abierto de ese lado. */
const ordered = <V extends string | number>(a: V | undefined, b: V | undefined) =>
  a !== undefined && b !== undefined && a > b ? { from: b, to: a } : { from: a, to: b };

const rangeTest = (
  type: "number" | "date",
  op: KapiConditionOperator,
  a: unknown,
  b: unknown
): Test | null => {
  const read = (v: unknown): string | number | undefined =>
    type === "date"
      ? (toIsoDay(v) ?? undefined)
      : typeof v === "number" && Number.isFinite(v)
        ? v
        : undefined;
  const from = read(a);
  const test = (filter: object) => columnFilterTest(type, filter as KapiColumnFilter);
  if (op === "between") return test(ordered(from, read(b)));
  if (from === undefined) return null;
  const same = test({ from, to: from })!;
  switch (op) {
    case "equals":
      return same;
    case "notEquals":
      return not(same);
    case "atLeast":
      return test({ from });
    case "atMost":
      return test({ to: from });
    case "greater": {
      const reach = test({ from })!;
      return (v) => reach(v) && !same(v);
    }
    case "less": {
      const reach = test({ to: from })!;
      return (v) => reach(v) && !same(v);
    }
    default:
      return null;
  }
};

/** La comprobación de una condición, o `null` si le falta el valor o no es de su tipo: no filtra. */
const conditionTest = (type: KapiConditionColumnType, c: KapiCondition): Test | null => {
  if (!OPERATORS[type].includes(c.op)) return null;
  if (c.op === "empty") return isEmpty;
  if (c.op === "notEmpty") return not(isEmpty);
  if (type === "boolean") return (v) => flag(v) === (c.op === "isTrue");
  if (type === "number" || type === "date") return rangeTest(type, c.op, c.value, c.to);
  if (type === "options") {
    const test = columnFilterTest("options", { values: c.values ?? [] });
    return test && c.op === "notIn" ? not(test) : test;
  }
  const value = c.value === undefined ? "" : String(c.value);
  if (c.op === "notContains") {
    const test = columnFilterTest("text", { op: "contains", value });
    return test && not(test);
  }
  return columnFilterTest("text", { op: c.op as "contains", value });
};

const testOf = (c: KapiCondition, columns: readonly KapiConditionColumn[]): Test | null => {
  const type = columns.find((x) => x.key === c.column)?.type;
  return type ? conditionTest(type, c) : null;
};

/** Las unidas con `or` van juntas, en un grupo. */
export const groupConditions = (conditions: readonly KapiCondition[]): KapiCondition[][] => {
  const groups: KapiCondition[][] = [];
  for (const c of conditions) {
    const group = groups.at(-1);
    if (c.join === "or" && group) group.push(c);
    else groups.push([c]);
  }
  return groups;
};

/**
 * Tras quitar condiciones, la que pasa a encabezar su grupo queda con `and`: con `or` se uniría al grupo
 * de arriba, con el que no tenía nada que ver.
 */
export const keepGroups = (
  before: readonly KapiCondition[],
  after: readonly KapiCondition[]
): KapiCondition[] => {
  const groups = groupConditions(before);
  const wasJoined = (c: KapiCondition, previous: KapiCondition) => {
    const group = groups.find((g) => g.some((x) => x.id === c.id));
    // La que encabezaba su grupo y ahora dice `or` es un cambio de la persona, no una que se quedó sin el suyo.
    return !group || group[0]!.id === c.id || group.some((x) => x.id === previous.id);
  };
  return after.map((c, i) => {
    const previous = after[i - 1];
    return c.join === "or" && !(previous && wasJoined(c, previous)) ? { ...c, join: "and" } : c;
  });
};

/** Las condiciones que filtran: su columna existe y tienen el valor que piden. Sirve para contarlas. */
export const completeConditions = (
  conditions: readonly KapiCondition[],
  columns: readonly KapiConditionColumn[]
): KapiCondition[] =>
  keepGroups(
    conditions,
    conditions.filter((c) => testOf(c, columns))
  );

/**
 * Las filas que cumplen las condiciones de `KapiConditionBuilder`: de cada grupo unido con `or` alcanza una, y se
 * cumplen todos los grupos. Una condición sin su valor no filtra. El texto ignora mayúsculas y acentos; una fila sin
 * el dato pasa «es distinto de», «no contiene» y «no es ninguna de». `getValue` lee el dato cuando no es `row[key]`.
 */
export const applyConditions = <T extends object>(
  rows: readonly T[],
  conditions: readonly KapiCondition[],
  columns: readonly KapiConditionColumn[],
  getValue: (row: T, column: string) => unknown = (row, column) => (row as Record<string, unknown>)[column]
): T[] => {
  const groups = groupConditions(completeConditions(conditions, columns)).map((group) =>
    group.map((c) => ({ column: c.column, test: testOf(c, columns)! }))
  );
  return rows.filter((row) => groups.every((g) => g.some(({ column, test }) => test(getValue(row, column)))));
};
