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

/** Por qué se ordenan las filas. Sin orden, cada dimensión va por nombre. */
export type KapiPivotSort = {
  /** Por el nombre de una dimensión en filas, o por los números de una medida. */
  by: "dimension" | "measure";
  /** Clave de la dimensión o de la medida. */
  key: string;
  /** Sentido. El valor vacío de una dimensión va siempre al final. */
  direction: "asc" | "desc";
  /** Con una medida: los valores de la columna que ordena, uno por dimensión en columnas. Sin esto, el total de la fila. */
  column?: readonly string[] | undefined;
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
  /** Orden de las filas. Uno que ya no corresponde a los campos elegidos se ignora. */
  sort?: KapiPivotSort | undefined;
};

/** Las cuatro zonas de `KapiPivot`. */
export type KapiPivotZone = "rows" | "columns" | "measures" | "filters";

/** Una columna de números: el camino de valores y la medida. */
export type KapiPivotColumn = {
  /** Identificador estable de la columna. */
  id: string;
  /** Nombre del valor en cada nivel del encabezado. */
  path: readonly string[];
  /** Los valores en los datos, sin traducir: `""` es el vacío. */
  keys: readonly string[];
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

/** Por nombre, con los números en orden natural y el vacío al final en los dos sentidos. */
const byName = (locale: string, sign = 1) => {
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return (a: string, b: string): number =>
    a === b ? 0 : a === "" ? 1 : b === "" ? -1 : sign * compare(a, b);
};

/** El orden, si todavía corresponde a los campos elegidos. */
const cleanSort = (
  sort: KapiPivotSort | undefined,
  { rows, columns, measures }: Pick<KapiPivotValue, "rows" | "columns" | "measures">
): KapiPivotSort | undefined => {
  if (!sort) return undefined;
  if (sort.by === "dimension") return rows.includes(sort.key) ? sort : undefined;
  if (!measures.includes(sort.key)) return undefined;
  return !sort.column || sort.column.length === columns.length ? sort : undefined;
};

/** La configuración sin repetidos, sin claves que no existen y sin un orden que ya no corresponde. */
export const cleanPivotValue = (
  value: KapiPivotValue,
  dimensions: readonly { key: string }[],
  measures: readonly { key: string }[]
): KapiPivotValue => {
  const dims = new Set(dimensions.map((d) => d.key));
  const nums = new Set(measures.map((m) => m.key));
  const zones = {
    rows: [...new Set(value.rows)].filter((k) => dims.has(k)),
    columns: [...new Set(value.columns)].filter((k) => dims.has(k)),
    measures: [...new Set(value.measures)].filter((k) => nums.has(k))
  };
  const sort = cleanSort(value.sort, zones);
  return {
    ...zones,
    ...(sort && { sort }),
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
  const { sort } = value;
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

  /* Orden de las filas por una medida: dónde se sumó la columna elegida, o todas para el total. */
  const sign = sort?.direction === "desc" ? -1 : 1;
  const sortCells: number[] = [];
  if (sort?.by === "measure") {
    const offset = value.measures.indexOf(sort.key);
    const leaf = sort.column?.reduce<Node | undefined>((node, key) => node?.children.get(key), columnRoot);
    for (let i = 0; i < leaves; i++) if (!sort.column || leaf?.leaf === i) sortCells.push(i * width + offset);
  }
  const weight = new Map<Node, number>();
  const weightOf = (node: Node): number => {
    let n = weight.get(node);
    if (n === undefined) {
      n = sortCells.reduce((sum, at) => sum + (node.cells.get(at) ?? 0), 0);
      weight.set(node, n);
    }
    return n;
  };
  const compareDesc = byName(locale, -1);
  const sortedRows = (node: Node, level: number): Node[] => {
    if (sort?.by === "measure")
      return [...node.children.values()].sort(
        (a, b) => sign * (weightOf(a) - weightOf(b)) || compare(a.key, b.key)
      );
    const byKey = sign < 0 && sort?.key === value.rows[level] ? compareDesc : compare;
    return [...node.children.values()].sort((a, b) => byKey(a.key, b.key));
  };

  /* Columnas: las hojas en orden, y por nivel cuántas abarca cada grupo. `cellAt` va de la posición
     en pantalla al lugar donde se sumó, que es el orden de llegada. */
  const columns: KapiPivotColumn[] = [];
  const headers: KapiPivotHeaderCell[][] = value.columns.map(() => []);
  const cellAt: number[] = [];
  const walkColumns = (node: Node, level: number, keys: string[]): number => {
    if (level === value.columns.length) {
      value.measures.forEach((measure, i) => {
        columns.push({ id: [...keys, measure].join(SEP), path: keys.map(name), keys, measure });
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
    for (const child of sortedRows(node, level)) {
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

/** El orden que sigue al tocar el encabezado de una dimensión: por nombre, y al revés. */
export const nextDimensionSort = (sort: KapiPivotSort | undefined, key: string): KapiPivotSort | undefined =>
  sort && (sort.by === "measure" || (sort.key === key && sort.direction === "desc"))
    ? undefined
    : { by: "dimension", key, direction: "desc" };

/** Si una columna de números es la que ordena las filas. */
export const isPivotSortColumn = (
  sort: KapiPivotSort | undefined,
  column: Pick<KapiPivotColumn, "keys" | "measure">
): boolean =>
  sort?.by === "measure" &&
  sort.key === column.measure &&
  (sort.column ?? []).length === column.keys.length &&
  column.keys.every((key, i) => sort.column?.[i] === key);

/** El orden que sigue al tocar una columna de números: de mayor a menor, al revés y sin orden. */
export const nextMeasureSort = (
  sort: KapiPivotSort | undefined,
  column: Pick<KapiPivotColumn, "keys" | "measure">
): KapiPivotSort | undefined => {
  const on = isPivotSortColumn(sort, column);
  if (on && sort?.direction === "asc") return undefined;
  return {
    by: "measure",
    key: column.measure,
    direction: on ? "asc" : "desc",
    ...(column.keys.length > 0 && { column: column.keys })
  };
};

/** Las claves de una zona, en orden. */
export const pivotZoneKeys = (value: KapiPivotValue, zone: KapiPivotZone): readonly string[] =>
  zone === "filters" ? Object.keys(value.filters) : value[zone];

const withZone = (value: KapiPivotValue, zone: KapiPivotZone, keys: readonly string[]): KapiPivotValue => {
  if (zone === "filters")
    return { ...value, filters: Object.fromEntries(keys.map((k) => [k, value.filters[k] ?? []])) };
  // El orden por una columna se apoya en las dimensiones de columnas: si cambian, ya no es esa columna.
  if (zone === "columns" && value.sort?.column) {
    const { sort: _sort, ...rest } = value;
    return { ...rest, columns: keys };
  }
  return { ...value, [zone]: keys };
};

/** Saca un campo de una zona. */
export const removePivotField = (value: KapiPivotValue, key: string, zone: KapiPivotZone): KapiPivotValue =>
  withZone(
    value,
    zone,
    pivotZoneKeys(value, zone).filter((k) => k !== key)
  );

/**
 * Pone un campo en una zona. `index` cuenta sin el propio campo (sin él, al final) y `from` es la zona de
 * la que sale; sin ella el campo se suma y sigue donde ya estaba.
 */
export const placePivotField = (
  value: KapiPivotValue,
  key: string,
  to: KapiPivotZone,
  index?: number,
  from?: KapiPivotZone
): KapiPivotValue => {
  const current = value.filters[key];
  const next = from && from !== to ? removePivotField(value, key, from) : value;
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
