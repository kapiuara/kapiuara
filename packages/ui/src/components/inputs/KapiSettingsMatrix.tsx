import { Lock } from "lucide-react";
import { useId, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiSpinner } from "../feedback/KapiSpinner";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { nodeText } from "../navigation/panelMiniLogic";
import type { KapiClassNames, KapiSlotName } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { joinIds } from "./fieldLogic";
import { present } from "./inputLogic";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiSwitch } from "./KapiSwitch";
import {
  bulkState,
  cellKey,
  groupSettingsRows,
  readCell,
  setCells,
  type SettingsCellId,
  type SettingsValue
} from "./settingsMatrixLogic";
import { SETTINGS_MATRIX_SLOTS } from "./settingsMatrixSlots";
import "./KapiSettingsMatrix.css";

/** Textos de `KapiSettingsMatrix` (clave `settingsMatrix`). */
export type KapiSettingsMatrixLabels = {
  /** Nombre accesible de la tabla (lo pisa `aria-label`). */
  table: string;
  /** Qué abarca la casilla de cada columna: se lee junto con el nombre de la columna. */
  allRows: string;
  /** Texto de la casilla de un grupo; su nombre accesible suma el del grupo. */
  allGroup: string;
  /** Explicación de una fila `locked` sin `lockedReason`. */
  locked: string;
  /** Descripción de los canales de una fila apagada (solo lectores de pantalla). */
  rowOff: string;
  /** Celda que no aplica (solo lectores de pantalla; a la vista va una raya). */
  unavailable: string;
  /** Celda que se está guardando (solo lectores de pantalla; a la vista va un giro). */
  saving: string;
};

export const DEFAULT_SETTINGS_MATRIX_LABELS: KapiSettingsMatrixLabels = {
  table: "Preferencias",
  allRows: "Todas las filas",
  allGroup: "Todo el grupo",
  locked: "Obligatorio: no se puede cambiar.",
  rowOff: "Se usa sólo con la fila encendida.",
  unavailable: "No aplica",
  saving: "Guardando"
};

/** Partes de `KapiSettingsMatrix` que acepta `classNames`. */
export type KapiSettingsMatrixClassNames = KapiClassNames<"settingsMatrix">;

/** Nivel de encabezado de los grupos de `KapiSettingsMatrix`. */
export type KapiSettingsMatrixTitleElement = "h2" | "h3" | "h4" | "h5" | "h6";

/** Una fila de `KapiSettingsMatrix`: lo que se configura. */
export type KapiSettingsMatrixRow<
  RowId extends string = string,
  ColId extends string = string,
  GroupId extends string = string
> = {
  /** Id de la fila: es la clave de `value`. */
  id: RowId;
  /** Nombre de la fila. */
  label: ReactNode;
  /** Aclaración bajo el nombre. */
  description?: ReactNode | undefined;
  /** Grupo de la fila: un id de `groups` o, sin `groups`, el título tal cual. */
  group?: GroupId | undefined;
  /** Fila obligatoria: se ve su valor y no se puede cambiar, tampoco desde la columna o el grupo. */
  locked?: boolean | undefined;
  /** Por qué está bloqueada, a la vista bajo el nombre. Sin esto, `labels.locked`. */
  lockedReason?: ReactNode | undefined;
  /** Fila que por ahora no se puede cambiar, sin explicación propia. */
  disabled?: boolean | undefined;
  /** Suma un interruptor general a la fila: sus celdas se usan sólo si está en `enabledRows`. */
  hasSwitch?: boolean | undefined;
  /** Columnas que no aplican a esta fila: la celda queda sin control. */
  unavailable?: readonly ColId[] | undefined;
};

/** Una columna de `KapiSettingsMatrix` (un canal). */
export type KapiSettingsMatrixColumn<ColId extends string = string> = {
  /** Id de la columna: es la clave de cada fila de `value`. */
  id: ColId;
  /** Nombre de la columna; en el ancho angosto, también el de cada celda. */
  label: ReactNode;
  /** Aclaración bajo el nombre (p. ej. por qué está deshabilitada). */
  description?: ReactNode | undefined;
  /** Columna que por ahora no se puede cambiar (p. ej. un canal sin activar). */
  disabled?: boolean | undefined;
};

/** Un grupo de filas de `KapiSettingsMatrix`. */
export type KapiSettingsMatrixGroup<GroupId extends string = string> = {
  /** Id del grupo: el `group` de sus filas. */
  id: GroupId;
  /** Título del grupo. */
  label: ReactNode;
  /** Aclaración bajo el título. */
  description?: ReactNode | undefined;
};

/** Una celda por sus ids. */
export type KapiSettingsMatrixCellId<RowId extends string = string, ColId extends string = string> = {
  /** Fila de la celda. */
  rowId: RowId;
  /** Columna de la celda. */
  columnId: ColId;
};

/** El valor: por fila, el de cada columna. Una celda que falta está apagada. */
export type KapiSettingsMatrixValue<
  RowId extends string = string,
  ColId extends string = string,
  Cell = boolean
> = { [R in RowId]?: { [C in ColId]?: Cell | undefined } | undefined };

/** Qué cambió: segundo argumento de `onChange`. */
export type KapiSettingsMatrixChange<RowId extends string = string, ColId extends string = string> = {
  /** Las celdas que cambiaron: una, o varias desde una columna o un grupo. Sirve tal cual para `saving`. */
  cells: KapiSettingsMatrixCellId<RowId, ColId>[];
};

/** El interruptor general que cambió: segundo argumento de `onEnabledRowsChange`. */
export type KapiSettingsMatrixRowChange<RowId extends string = string> = {
  /** Fila del interruptor. */
  rowId: RowId;
  /** Cómo quedó. */
  enabled: boolean;
};

/** Lo que recibe `renderCell` para dibujar una celda propia. */
export type KapiSettingsMatrixCell<
  RowId extends string = string,
  ColId extends string = string,
  Cell = boolean
> = {
  /** Fila de la celda. */
  row: KapiSettingsMatrixRow<RowId, ColId>;
  /** Columna de la celda. */
  column: KapiSettingsMatrixColumn<ColId>;
  /** Valor de la celda, o `undefined` si falta. */
  value: Cell | undefined;
  /** Cambia el valor. No hace nada en una celda bloqueada, deshabilitada o que se está guardando. */
  onChange: (value: Cell) => void;
  /** La celda está en `saving`: el giro ya lo dibuja la matriz. */
  saving: boolean;
  /**
   * Para pasar al control: su nombre («Fila, Columna»), si está deshabilitado y, cuando hay algo que decir
   * (fila bloqueada o apagada, columna deshabilitada, guardando), la descripción que lo cuenta.
   */
  controlProps: { "aria-label": string; disabled: boolean; "aria-describedby"?: string | undefined };
};

/** Atributos nativos (`id`, `data-*`…) van al contenedor; `aria-label` y `aria-labelledby`, a la tabla. */
export type KapiSettingsMatrixProps<
  RowId extends string = string,
  ColId extends string = string,
  GroupId extends string = string,
  Cell = boolean
> = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "defaultValue"> & {
  /** Filas, en orden. */
  rows: readonly KapiSettingsMatrixRow<RowId, NoInfer<ColId>, NoInfer<GroupId>>[];
  /** Columnas, en orden. */
  columns: readonly KapiSettingsMatrixColumn<ColId>[];
  /** Títulos y orden de los grupos. Un grupo sin filas no se dibuja; las filas sin grupo van primero. */
  groups?: readonly KapiSettingsMatrixGroup<GroupId>[] | undefined;
  // Escrito entero y sin `NoInfer`: así `Cell` sale también de un objeto literal, y las claves no
  // anclan los ids (pesan menos que `rows` y `columns`; lo fija el test de tipos).
  /** Controlado: el valor de cada celda. */
  value?: { [R in RowId]?: { [C in ColId]?: Cell | undefined } | undefined } | undefined;
  /** No controlado: el valor de cada celda al empezar. */
  defaultValue?: { [R in RowId]?: { [C in ColId]?: Cell | undefined } | undefined } | undefined;
  /** Recibe el valor completo y las celdas que cambiaron. */
  onChange?:
    | ((
        value: KapiSettingsMatrixValue<RowId, ColId, Cell>,
        change: KapiSettingsMatrixChange<RowId, ColId>
      ) => void)
    | undefined;
  /** Controlado: las filas con `hasSwitch` que están encendidas. */
  enabledRows?: readonly NoInfer<RowId>[] | undefined;
  /** No controlado: las filas con `hasSwitch` encendidas al empezar. */
  defaultEnabledRows?: readonly NoInfer<RowId>[] | undefined;
  /** Recibe las filas encendidas y cuál cambió. Los valores de la fila se conservan al apagarla. */
  onEnabledRowsChange?:
    ((enabledRows: RowId[], change: KapiSettingsMatrixRowChange<RowId>) => void) | undefined;
  /** Celdas que se están guardando: muestran un giro y no cambian, sin perder el foco. */
  saving?: readonly KapiSettingsMatrixCellId<NoInfer<RowId>, NoInfer<ColId>>[] | undefined;
  /**
   * Dibuja una celda propia (p. ej. un `KapiSelect` con la prioridad). Con `undefined` la celda es el
   * interruptor de siempre, que escribe `true` o `false`: si el valor no es booleano, dibuja todas las
   * celdas. Una celda propia no entra en las casillas de columna ni de grupo.
   */
  renderCell?:
    ((cell: KapiSettingsMatrixCell<RowId, ColId, NoInfer<Cell>>) => ReactNode | undefined) | undefined;
  /** Casilla en cada columna para prenderla o apagarla entera. @default true */
  columnToggles?: boolean | undefined;
  /** Casilla en cada grupo para prenderlo o apagarlo entero. @default true */
  groupToggles?: boolean | undefined;
  /** Nivel de encabezado de los grupos. @default "h3" */
  groupTitleAs?: KapiSettingsMatrixTitleElement | undefined;
  /** Deshabilita la matriz entera. */
  disabled?: boolean | undefined;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiSettingsMatrixLabels> | undefined;
  /** Clases por parte: `classNames={{ row: "mi-fila" }}`. Se suman a las propias. */
  classNames?: KapiSettingsMatrixClassNames | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

type Row = KapiSettingsMatrixRow;

/** Lo que la matriz sabe de una celda antes de dibujarla. */
type CellModel = SettingsCellId & {
  kind: "switch" | "custom" | "unavailable";
  /** El contenido de una celda propia. */
  content: ReactNode;
  /** Bloqueada, deshabilitada o de una fila apagada. */
  disabled: boolean;
  saving: boolean;
};

/**
 * Matriz de preferencias: filas (lo que se configura) por columnas (los canales), con un interruptor
 * en cada celda. Las filas van por grupos; una fila puede estar bloqueada con su explicación, llevar
 * un interruptor general o no aplicar a una columna, y una casilla prende o apaga una columna o un
 * grupo entero sin tocar lo bloqueado. Es una tabla real; cuando la propia matriz es angosta cada
 * fila pasa a ser un bloque con sus canales debajo, con el mismo DOM. Para responder una encuesta va
 * `KapiMatrix`.
 */
export const KapiSettingsMatrix = <
  RowId extends string = string,
  ColId extends string = string,
  GroupId extends string = string,
  Cell = boolean
>({
  rows,
  columns,
  groups,
  value: valueProp,
  defaultValue,
  onChange,
  enabledRows: enabledRowsProp,
  defaultEnabledRows,
  onEnabledRowsChange,
  saving,
  renderCell,
  columnToggles = true,
  groupToggles = true,
  groupTitleAs: GroupTitle = "h3",
  disabled = false,
  labels,
  className,
  classNames,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...rest
}: KapiSettingsMatrixProps<RowId, ColId, GroupId, Cell>) => {
  const tx = useLabels("settingsMatrix", DEFAULT_SETTINGS_MATRIX_LABELS, labels);
  const baseId = useId();
  const part = (name: KapiSlotName<"settingsMatrix">, extra?: string) =>
    slot(SETTINGS_MATRIX_SLOTS, name, classNames, extra);

  // Lo que cambió viaja al lado del valor: el hook de estado sólo conoce el valor.
  const lastCells = useRef<SettingsCellId[]>([]);
  const [value, setValue] = useControllableState<SettingsValue<Cell>>(
    valueProp as SettingsValue<Cell> | undefined,
    () => (defaultValue ?? {}) as SettingsValue<Cell>,
    (next) =>
      onChange?.(next as KapiSettingsMatrixValue<RowId, ColId, Cell>, {
        cells: lastCells.current as KapiSettingsMatrixCellId<RowId, ColId>[]
      })
  );
  const lastRow = useRef<KapiSettingsMatrixRowChange<RowId> | null>(null);
  const [enabledRows, setEnabledRows] = useControllableState<readonly RowId[], RowId[]>(
    enabledRowsProp,
    () => defaultEnabledRows ?? [],
    (next) => {
      if (lastRow.current) onEnabledRowsChange?.(next, lastRow.current);
    }
  );

  const change = (cells: readonly SettingsCellId[], next: Cell) => {
    const result = setCells(value, cells, next);
    if (result.changed.length === 0) return;
    lastCells.current = result.changed;
    setValue(result.value);
  };
  const switchRow = (rowId: RowId, enabled: boolean) => {
    lastRow.current = { rowId, enabled };
    setEnabledRows(enabled ? [...enabledRows, rowId] : enabledRows.filter((id) => id !== rowId));
  };

  const savingKeys = new Set(saving?.map((c) => cellKey(c.rowId, c.columnId)));
  const isOff = (row: Row) => row.hasSwitch === true && !enabledRows.includes(row.id as RowId);

  const allRowsId = `${baseId}-all`;
  const columnLabelId = (index: number) => `${baseId}-c${index}`;

  /** Lo que explica el estado de una celda: igual en el interruptor y en una celda propia. */
  const describedBy = (row: Row, key: string, index: number, cellSaving: boolean) => {
    const column = columns[index]!;
    return joinIds(
      row.locked && `${key}-lock`,
      isOff(row) && `${key}-off`,
      column.disabled && present(column.description) && `${columnLabelId(index)}-desc`,
      cellSaving && `${key}c${index}-saving`
    );
  };

  const modelOf = (
    row: KapiSettingsMatrixRow<RowId, ColId, GroupId>,
    column: KapiSettingsMatrixColumn<ColId>,
    key: string,
    index: number
  ): CellModel => {
    const id = { rowId: row.id, columnId: column.id };
    const cellSaving = savingKeys.has(cellKey(row.id, column.id));
    const cellDisabled =
      disabled || row.locked === true || row.disabled === true || column.disabled === true || isOff(row);
    const model = { ...id, content: undefined, disabled: cellDisabled, saving: cellSaving };
    if (row.unavailable?.includes(column.id)) return { ...model, kind: "unavailable" };
    const describedby = describedBy(row, key, index, cellSaving);
    const content = renderCell?.({
      row,
      column,
      value: readCell(value, row.id, column.id),
      onChange: (next) => {
        if (!cellDisabled && !cellSaving) change([id], next);
      },
      saving: cellSaving,
      controlProps: {
        "aria-label": `${nodeText(row.label) || row.id}, ${nodeText(column.label) || column.id}`,
        disabled: cellDisabled,
        ...(describedby !== undefined && { "aria-describedby": describedby })
      }
    });
    return content === undefined ? { ...model, kind: "switch" } : { ...model, kind: "custom", content };
  };

  const sections = groupSettingsRows(rows, groups).map((section, sectionIndex) => ({
    ...section,
    rows: section.rows.map((row, rowIndex) => {
      const key = `${baseId}-g${sectionIndex}r${rowIndex}`;
      return { row, key, cells: columns.map((column, index) => modelOf(row, column, key, index)) };
    })
  }));

  /** La casilla que abarca varias celdas; `null` si ninguna se puede llegar a cambiar. */
  const bulkBox = (
    entries: readonly { row: Row; cells: readonly CellModel[] }[],
    pick: (cell: CellModel) => boolean,
    props: { label: ReactNode; "aria-labelledby": string; "aria-describedby"?: string | undefined }
  ): ReactNode => {
    const switches = entries.flatMap(({ row, cells }) =>
      row.locked ? [] : cells.filter((cell) => cell.kind === "switch" && pick(cell))
    );
    if (switches.length === 0) return null;
    const free = switches.filter((cell) => !cell.disabled);
    const state = bulkState(value, free.length > 0 ? free : switches);
    // Mientras se guarda una de sus celdas, espera: cambiar sólo las demás la dejaría a medias.
    const waiting = free.some((cell) => cell.saving);
    return (
      <KapiCheckbox
        {...props}
        checked={state === "all"}
        ref={(el) => {
          if (el) el.indeterminate = state === "some";
        }}
        disabled={free.length === 0}
        aria-disabled={waiting || undefined}
        onChange={(event) => {
          // El click borra el estado mixto; si nada cambia, no hay render que lo devuelva.
          event.target.indeterminate = state === "some";
          // Sólo celdas con interruptor: su valor es booleano (ver `renderCell`).
          if (!waiting) change(free, (state !== "all") as Cell);
        }}
      />
    );
  };

  const entries = sections.flatMap((section) => section.rows);
  const heads = columns.map((column, index) => {
    const id = columnLabelId(index);
    const descriptionId = present(column.description) ? `${id}-desc` : undefined;
    const label = (
      <span id={id} {...part("columnLabel")}>
        {column.label}
      </span>
    );
    const box = columnToggles
      ? bulkBox(entries, (cell) => cell.columnId === column.id, {
          label,
          "aria-labelledby": `${id} ${allRowsId}`,
          "aria-describedby": descriptionId
        })
      : null;
    return { column, label, box, descriptionId };
  });
  const hasBoxes = heads.some((head) => head.box !== null);
  // En el ancho angosto el encabezado sólo queda a la vista si dice algo que las filas no repiten.
  const headUseful = hasBoxes || heads.some((head) => head.descriptionId !== undefined);

  const renderRow = (row: KapiSettingsMatrixRow<RowId, ColId, GroupId>, cells: CellModel[], key: string) => {
    const labelId = `${key}-label`;
    const off = isOff(row);
    const lockId = row.locked ? `${key}-lock` : undefined;
    const offId = off ? `${key}-off` : undefined;
    const label = (
      <span id={labelId} {...part("rowLabel")}>
        {row.label}
      </span>
    );
    const description = present(row.description) ? (
      <span {...part("rowDescription")}>{row.description}</span>
    ) : undefined;
    return (
      <tr key={row.id} role="row" {...part("row", off ? "is-off" : undefined)}>
        <th scope="row" role="rowheader" {...part("rowHeader")}>
          {row.hasSwitch ? (
            <KapiSwitch
              label={label}
              help={description}
              checked={!off}
              disabled={disabled || row.locked === true || row.disabled === true}
              aria-describedby={lockId}
              onChange={(event) => switchRow(row.id, event.target.checked)}
            />
          ) : (
            <>
              {label}
              {description}
            </>
          )}
          {lockId !== undefined && (
            <span id={lockId} {...part("lock")}>
              <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>{present(row.lockedReason) ? row.lockedReason : tx.locked}</span>
            </span>
          )}
          {offId !== undefined && (
            <span id={offId} hidden>
              {tx.rowOff}
            </span>
          )}
        </th>
        {cells.map((cell, index) => {
          const column = columns[index]!;
          const cellId = `${key}c${index}`;
          const savingId = cell.saving ? `${cellId}-saving` : undefined;
          if (cell.kind === "unavailable")
            return (
              <td key={cell.columnId} role="cell" {...part("cell", "kapi-setmatrix__cell--none")}>
                <span {...part("unavailable")} aria-hidden="true">
                  {"—"}
                </span>
                <span className="kapi-sr-only">{tx.unavailable}</span>
              </td>
            );
          return (
            <td
              key={cell.columnId}
              role="cell"
              {...part("cell", cell.kind === "custom" ? "kapi-setmatrix__cell--custom" : undefined)}
            >
              {cell.kind === "custom" ? (
                <>
                  <span {...part("cellLabel")} aria-hidden="true">
                    {column.label}
                  </span>
                  <div {...part("control")}>{cell.content}</div>
                </>
              ) : (
                <KapiSwitch
                  label={
                    <span id={cellId} {...part("cellLabel")}>
                      {column.label}
                    </span>
                  }
                  checked={readCell(value, cell.rowId, cell.columnId) === true}
                  disabled={cell.disabled}
                  aria-disabled={cell.saving || undefined}
                  aria-labelledby={`${labelId} ${cellId}`}
                  aria-describedby={describedBy(row, key, index, cell.saving)}
                  onChange={(event) => {
                    if (!cell.saving) change([cell], event.target.checked as Cell);
                  }}
                />
              )}
              {savingId !== undefined && (
                <span {...part("saving")}>
                  <KapiSpinner size="xs" decorative />
                  <span id={savingId} className="kapi-sr-only">
                    {tx.saving}
                  </span>
                </span>
              )}
            </td>
          );
        })}
      </tr>
    );
  };

  return (
    <div {...rest} {...part("root", className)}>
      {/* Roles explícitos, como en `KapiMatrix`: el ancho angosto cambia el `display` de la tabla y
          el navegador le quitaría los implícitos. */}
      <table
        role="table"
        aria-label={ariaLabel ?? (ariaLabelledby === undefined ? tx.table : undefined)}
        aria-labelledby={ariaLabelledby}
        {...part("table")}
      >
        <thead role="rowgroup" {...part("head", headUseful ? undefined : "kapi-setmatrix__head--plain")}>
          <tr role="row">
            <td role="cell" {...part("corner")}>
              {hasBoxes && <span id={allRowsId}>{tx.allRows}</span>}
            </td>
            {heads.map(({ column, label, box, descriptionId }) => (
              <th
                key={column.id}
                scope="col"
                role="columnheader"
                {...part(
                  "columnHeader",
                  box === null && descriptionId === undefined ? "kapi-setmatrix__colhead--plain" : undefined
                )}
              >
                {box ?? label}
                {descriptionId !== undefined && (
                  <span id={descriptionId} {...part("columnDescription")}>
                    {column.description}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        {sections.map((section, sectionIndex) => {
          const key = `${baseId}-g${sectionIndex}`;
          const titleId = `${key}-title`;
          const box =
            section.id !== undefined && groupToggles
              ? bulkBox(section.rows, () => true, {
                  label: <span id={`${key}-all`}>{tx.allGroup}</span>,
                  "aria-labelledby": `${titleId} ${key}-all`
                })
              : null;
          return (
            <tbody key={section.id ?? ""} role="rowgroup" {...part("group")}>
              {section.id !== undefined && (
                <tr role="row" {...part("groupHeader")}>
                  <th scope="rowgroup" role="rowheader" colSpan={box ? 1 : columns.length + 1}>
                    <GroupTitle id={titleId} {...part("groupTitle")}>
                      {section.group?.label ?? section.id}
                    </GroupTitle>
                    {present(section.group?.description) && (
                      <span {...part("groupDescription")}>{section.group?.description}</span>
                    )}
                  </th>
                  {box && (
                    <td role="cell" colSpan={columns.length} {...part("groupToggle")}>
                      {box}
                    </td>
                  )}
                </tr>
              )}
              {section.rows.map(({ row, cells, key: rowKey }) => renderRow(row, cells, rowKey))}
            </tbody>
          );
        })}
      </table>
    </div>
  );
};
