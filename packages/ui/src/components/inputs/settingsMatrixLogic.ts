// Lógica pura de KapiSettingsMatrix: secciones, celdas y casillas de columna y de grupo.

export type SettingsCellId = { rowId: string; columnId: string };

/** El valor de la matriz con ids de texto: por fila, el de cada columna. */
export type SettingsValue<Cell> = Readonly<
  Record<string, Readonly<Record<string, Cell | undefined>> | undefined>
>;

export type SettingsSection<Row, Group> = {
  /** Id del grupo; `undefined` para las filas sueltas. */
  id: string | undefined;
  /** El grupo declarado en `groups`, si está. */
  group: Group | undefined;
  rows: Row[];
};

/** Clave de una celda. En JSON: los ids son texto libre y un separador propio podría repetirse. */
export const cellKey = (rowId: string, columnId: string): string => JSON.stringify([rowId, columnId]);

/**
 * Las filas por grupo: primero las sueltas (después de un grupo parecerían parte de él), después los
 * grupos en el orden de `groups` y al final los que nadie declaró, por orden de aparición.
 */
export const groupSettingsRows = <Row extends { group?: string | undefined }, Group extends { id: string }>(
  rows: readonly Row[],
  groups: readonly Group[] = []
): SettingsSection<Row, Group>[] => {
  const sections = new Map<string | undefined, SettingsSection<Row, Group>>();
  sections.set(undefined, { id: undefined, group: undefined, rows: [] });
  for (const group of groups) sections.set(group.id, { id: group.id, group, rows: [] });
  for (const row of rows) {
    const section = sections.get(row.group) ?? { id: row.group, group: undefined, rows: [] };
    section.rows.push(row);
    sections.set(row.group, section);
  }
  return [...sections.values()].filter((section) => section.rows.length > 0);
};

export const readCell = <Cell>(
  value: SettingsValue<Cell>,
  rowId: string,
  columnId: string
): Cell | undefined => value[rowId]?.[columnId];

/** Pone `next` en `cells`, sin mutar. `changed` son los ids (y nada más) de las que tenían otro valor. */
export const setCells = <Cell>(
  value: SettingsValue<Cell>,
  cells: readonly SettingsCellId[],
  next: Cell
): { value: SettingsValue<Cell>; changed: SettingsCellId[] } => {
  const changed = cells
    .filter((c) => !Object.is(readCell(value, c.rowId, c.columnId), next))
    .map(({ rowId, columnId }) => ({ rowId, columnId }));
  if (changed.length === 0) return { value, changed };
  const result = { ...value };
  for (const { rowId, columnId } of changed) result[rowId] = { ...result[rowId], [columnId]: next };
  return { value: result, changed };
};

export type BulkState = "none" | "some" | "all";

/** Cómo va la casilla que abarca `cells`: ninguna, algunas o todas encendidas. */
export const bulkState = (value: SettingsValue<unknown>, cells: readonly SettingsCellId[]): BulkState => {
  const on = cells.filter((c) => readCell(value, c.rowId, c.columnId) === true).length;
  if (on === 0) return "none";
  return on === cells.length ? "all" : "some";
};
