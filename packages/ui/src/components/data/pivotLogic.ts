/*
 * El cálculo de `KapiPivot`, sin DOM: agrupar, sumar y ordenar, y mover un campo entre zonas.
 * Los datos se recorren UNA vez, así que el costo no depende de cuántas columnas salgan.
 */

/** Una dimensión: por qué se agrupa. `key` es la clave en los datos. */
export type KapiPivotDimension = {
  /** Clave del campo en cada dato. */
  key: string;
  /** Nombre visible. */
  label: string;
};

/** Una medida: qué número se suma. */
export type KapiPivotMeasure = {
  /** Clave del campo en cada dato. */
  key: string;
  /** Nombre visible. */
  label: string;
  /** Cómo se escribe el número (moneda, porcentaje). Sin esto, el formato del idioma. */
  format?: ((value: number) => string) | undefined;
};

/** Qué campo va en cada zona, por clave. */
export type KapiPivotValue = {
  /** Dimensiones en filas, de la que agrupa afuera a la de adentro. */
  rows: readonly string[];
  /** Dimensiones en columnas, de la que agrupa afuera a la de adentro. */
  columns: readonly string[];
  /** Medidas: una columna por cada una. */
  measures: readonly string[];
  /** Valores elegidos por dimensión. Una lista vacía no filtra; `""` es el valor vacío. */
  filters: Readonly<Record<string, readonly string[]>>;
};

/** Las cuatro zonas de `KapiPivot`. */
export type KapiPivotZone = "rows" | "columns" | "measures" | "filters";

/** Una columna de números: el camino de valores y la medida. */
export type KapiPivotColumn = {
  /** Identificador estable de la columna. */
  id: string;
  /** Nombre del valor en cada nivel del encabezado. */
  path: readonly string[];
  /** Clave de la medida. */
  measure: string;
};

/** Una fila del resultado. Vienen todas en orden: cada padre y, debajo, sus hijos. */
export type KapiPivotRow = {
  /** Identificador estable de la fila. */
  id: string;
  /** Nivel, desde 0. */
  level: number;
  /** Nombre del valor. */
  label: string;
  /** Nombres desde el nivel 0 hasta el propio. */
  path: readonly string[];
  /** Si tiene filas hijas. */
  hasChildren: boolean;
};

/** Un grupo del encabezado y cuántas columnas abarca. */
export type KapiPivotHeaderCell = { id: string; label: string; span: number };

/** Lo que calcula `pivotData`. */
export type KapiPivotResult = {
  /** Las columnas de números, en orden. */
  columns: readonly KapiPivotColumn[];
  /** Un renglón de encabezado por dimensión en columnas. */
  headers: readonly (readonly KapiPivotHeaderCell[])[];
  /** Todas las filas, estén abiertas o cerradas en pantalla. */
  rows: readonly KapiPivotRow[];
  /** El total de cada columna. */
  totals: readonly number[];
  /** Los números de una fila, uno por columna. Se arman al pedirlos: con muchas columnas pesan. */
  getValues: (row: KapiPivotRow) => number[];
};

/** Opciones de `pivotData`. */
export type KapiPivotDataOptions = {
  /** Dimensiones disponibles. */
  dimensions: readonly KapiPivotDimension[];
  /** Medidas disponibles. */
  measures: readonly KapiPivotMeasure[];
  /** Qué va en cada zona. Una clave que no existe se ignora. */
  value: KapiPivotValue;
  /** Nombre del valor vacío. @default "Sin dato" */
  emptyLabel?: string | undefined;
  /** Idioma para ordenar los nombres. @default "es" */
  locale?: string | undefined;
};

const SEP = "\u0000";

/** El valor de una celda como clave de grupo: `null`, `undefined` y `""` son el mismo vacío. */
export const pivotKey = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

const toNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Por nombre, con los números en orden natural y el vacío al final. */
const byName = (locale: string) => {
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return (a: string, b: string): number => (a === b ? 0 : a === "" ? 1 : b === "" ? -1 : compare(a, b));
};

/** La configuración sin repetidos ni claves que no existen; una dimensión va en filas o en columnas. */
export const cleanPivotValue = (
  value: KapiPivotValue,
  dimensions: readonly { key: string }[],
  measures: readonly { key: string }[]
): KapiPivotValue => {
  const dims = new Set(dimensions.map((d) => d.key));
  const nums = new Set(measures.map((m) => m.key));
  const rows = [...new Set(value.rows)].filter((k) => dims.has(k));
  return {
    rows,
    columns: [...new Set(value.columns)].filter((k) => dims.has(k) && !rows.includes(k)),
    measures: [...new Set(value.measures)].filter((k) => nums.has(k)),
    filters: Object.fromEntries(Object.entries(value.filters).filter(([k]) => dims.has(k)))
  };
};

type Node = { key: string; children: Map<string, Node>; cells: Map<number, number>; leaf: number };
const newNode = (key: string): Node => ({ key, children: new Map(), cells: new Map(), leaf: -1 });
const childOf = (node: Node, key: string): Node => {
  let child = node.children.get(key);
  if (!child) {
    child = newNode(key);
    node.children.set(key, child);
  }
  return child;
};

/**
 * Agrupa y suma los datos según las zonas: la misma cuenta que dibuja `KapiPivot`, para exportarla o
 * usarla sin la tabla. Lo que no es un número suma cero.
 */
export const pivotData = (data: readonly object[], options: KapiPivotDataOptions): KapiPivotResult => {
  const { dimensions, measures, emptyLabel = "Sin dato", locale = "es" } = options;
  const value = cleanPivotValue(options.value, dimensions, measures);
  const name = (key: string) => (key === "" ? emptyLabel : key);
  const compare = byName(locale);
  const filters = Object.entries(value.filters)
    .filter(([, chosen]) => chosen.length > 0)
    .map(([key, chosen]) => [key, new Set(chosen)] as const);
  const width = value.measures.length;

  const columnRoot = newNode("");
  const rowRoot = newNode("");
  let leaves = 0;
  let any = false;
  for (const item of data) {
    const record = item as Record<string, unknown>;
    if (!filters.every(([key, chosen]) => chosen.has(pivotKey(record[key])))) continue;
    any = true;
    let column = columnRoot;
    for (const key of value.columns) column = childOf(column, pivotKey(record[key]));
    if (column.leaf < 0) column.leaf = leaves++;
    const base = column.leaf * width;
    const numbers = value.measures.map((key) => toNumber(record[key]));
    const add = (node: Node) =>
      numbers.forEach((n, i) => node.cells.set(base + i, (node.cells.get(base + i) ?? 0) + n));
    let row = rowRoot;
    add(row);
    for (const key of value.rows) {
      row = childOf(row, pivotKey(record[key]));
      add(row);
    }
  }

  const sorted = (node: Node) => [...node.children.values()].sort((a, b) => compare(a.key, b.key));

  /* Columnas: las hojas en orden, y por nivel cuántas abarca cada grupo. `cellAt` va de la posición
     en pantalla al lugar donde se sumó, que es el orden de llegada. */
  const columns: KapiPivotColumn[] = [];
  const headers: KapiPivotHeaderCell[][] = value.columns.map(() => []);
  const cellAt: number[] = [];
  const walkColumns = (node: Node, level: number, keys: string[]): number => {
    if (level === value.columns.length) {
      value.measures.forEach((measure, i) => {
        columns.push({ id: [...keys, measure].join(SEP), path: keys.map(name), measure });
        cellAt.push(node.leaf * width + i);
      });
      return width;
    }
    let total = 0;
    for (const child of sorted(node)) {
      const path = [...keys, child.key];
      const cell = { id: path.join(SEP), label: name(child.key), span: 0 };
      headers[level]!.push(cell);
      cell.span = walkColumns(child, level + 1, path);
      total += cell.span;
    }
    return total;
  };
  if (any && width > 0) walkColumns(columnRoot, 0, []);

  const rows: KapiPivotRow[] = [];
  const nodes = new Map<string, Node>();
  const walkRows = (node: Node, level: number, parent: string, path: readonly string[]) => {
    for (const child of sorted(node)) {
      const id = parent + SEP + child.key;
      const names = [...path, name(child.key)];
      nodes.set(id, child);
      rows.push({ id, level, label: name(child.key), path: names, hasChildren: child.children.size > 0 });
      walkRows(child, level + 1, id, names);
    }
  };
  walkRows(rowRoot, 0, "", []);

  const valuesOf = (node: Node | undefined) => cellAt.map((at) => node?.cells.get(at) ?? 0);
  return {
    columns,
    headers: width > 0 ? headers : [],
    rows,
    totals: valuesOf(rowRoot),
    getValues: (row) => valuesOf(nodes.get(row.id))
  };
};

/** Las filas a la vista: las de nivel 0 y las hijas de una abierta. */
export const visiblePivotRows = (
  rows: readonly KapiPivotRow[],
  isOpen: (id: string) => boolean
): KapiPivotRow[] => {
  const out: KapiPivotRow[] = [];
  let closedAt = Infinity;
  for (const row of rows) {
    if (row.level > closedAt) continue;
    out.push(row);
    closedAt = row.hasChildren && !isOpen(row.id) ? row.level : Infinity;
  }
  return out;
};

/** Los valores distintos de una dimensión, en orden, para elegir en su filtro. */
export const pivotFieldValues = (
  data: readonly object[],
  key: string,
  emptyLabel: string,
  locale: string
): { id: string; label: string }[] => {
  const keys = new Set(data.map((item) => pivotKey((item as Record<string, unknown>)[key])));
  return [...keys].sort(byName(locale)).map((id) => ({ id, label: id === "" ? emptyLabel : id }));
};

/** Las claves de una zona, en orden. */
export const pivotZoneKeys = (value: KapiPivotValue, zone: KapiPivotZone): readonly string[] =>
  zone === "filters" ? Object.keys(value.filters) : value[zone];

const withZone = (value: KapiPivotValue, zone: KapiPivotZone, keys: readonly string[]): KapiPivotValue =>
  zone === "filters"
    ? { ...value, filters: Object.fromEntries(keys.map((k) => [k, value.filters[k] ?? []])) }
    : { ...value, [zone]: keys };

/** Saca un campo de una zona. */
export const removePivotField = (value: KapiPivotValue, key: string, zone: KapiPivotZone): KapiPivotValue =>
  withZone(
    value,
    zone,
    pivotZoneKeys(value, zone).filter((k) => k !== key)
  );

/**
 * Pone un campo en una zona. `index` cuenta sin el propio campo (sin él, al final) y `from` es la zona de
 * la que sale. Una dimensión no puede estar en filas y en columnas a la vez: al entrar en una deja la otra.
 */
export const placePivotField = (
  value: KapiPivotValue,
  key: string,
  to: KapiPivotZone,
  index?: number,
  from?: KapiPivotZone
): KapiPivotValue => {
  const current = value.filters[key];
  let next = from && from !== to ? removePivotField(value, key, from) : value;
  if (to === "rows") next = removePivotField(next, key, "columns");
  if (to === "columns") next = removePivotField(next, key, "rows");
  const keys = pivotZoneKeys(next, to).filter((k) => k !== key);
  const at = Math.max(0, Math.min(index ?? keys.length, keys.length));
  const placed = withZone(next, to, [...keys.slice(0, at), key, ...keys.slice(at)]);
  return to === "filters" && current ? { ...placed, filters: { ...placed.filters, [key]: current } } : placed;
};

/** El encabezado recortado a las primeras `count` columnas. */
export const clipPivotHeaders = (
  headers: KapiPivotResult["headers"],
  count: number
): KapiPivotHeaderCell[][] =>
  headers.map((level) => {
    let left = count;
    return level.flatMap((cell) => {
      const span = Math.min(cell.span, left);
      left -= span;
      return span > 0 ? [{ ...cell, span }] : [];
    });
  });
