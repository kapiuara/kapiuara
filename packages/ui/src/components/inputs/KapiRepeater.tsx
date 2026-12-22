import type { KapiClassNames } from "../slotCatalog";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { Plus, Trash2 } from "lucide-react";
import { focusableWithin } from "../../hooks/focusLogic";
import { activeElementOf } from "../../hooks/ownerDocument";
import { useControllableState } from "../../hooks/useControllableState";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import type { KapiFieldHelpPosition } from "./fieldLogic";
import { KapiButton } from "./KapiButton";
import { KapiField, type KapiFieldProps } from "./KapiField";
import { KapiFieldset } from "./KapiFieldset";
import {
  addRow,
  canAddRow,
  canRemoveRow,
  focusAfterRemove,
  reconcileRowIds,
  removeRow,
  repeaterColumnIndex,
  repeaterTemplate,
  updateRow,
  type KapiRepeaterColumn,
  type KapiRepeaterFocusTarget
} from "./repeaterLogic";
import { REPEATER_SLOTS } from "./repeaterSlots";
import "./KapiRepeater.css";
import type { KapiSize } from "../scaleLogic";

export type { KapiRepeaterColumn };

/** Textos de `KapiRepeater` (clave `repeater` del provider). */
export type KapiRepeaterLabels = {
  /** Botón que agrega una fila. */
  add: string;
  /** Nombre de una fila (`n` desde 1): nombra su grupo y llega a `renderRow` como `rowLabel`. */
  row: (n: number) => string;
  /** Nombre accesible del botón que quita la fila `n`. */
  removeRow: (n: number) => string;
  /** Anuncio al agregar la fila `n` (con `total` filas después). */
  added: (n: number, total: number) => string;
  /** Anuncio al quitar la fila `n` (con `total` filas después). */
  removed: (n: number, total: number) => string;
  /** Rótulo por defecto de `KapiRepeaterTotal`. */
  total: string;
};

export const DEFAULT_REPEATER_LABELS: KapiRepeaterLabels = {
  add: "Agregar fila",
  row: (n) => `Fila ${n}`,
  removeRow: (n) => `Quitar fila ${n}`,
  added: (n) => `Fila ${n} agregada`,
  removed: (n) => `Fila ${n} quitada`,
  total: "Total"
};

/**
 * Partes de `KapiRepeater` que acepta `classNames`. Las de `KapiRepeaterCell` y `KapiRepeaterTotal`
 * (`cell`, `total`, `totalLabel`, `totalValue`) también llegan desde acá, y cada una suma además su
 * propia `className`.
 */
export type KapiRepeaterClassNames = KapiClassNames<"repeater">;

/** Lo que recibe `renderRow` además de la fila. */
export type KapiRepeaterRowContext<Row> = {
  /** Posición de la fila, desde 0. */
  index: number;
  /** Cambia esta fila: sobre una fila objeto es un parche (`update({ amount })`); si no, la reemplaza. */
  update: (change: Partial<Row> | Row) => void;
  /** Quita esta fila (no hace nada en el mínimo de `min`). */
  remove: () => void;
  /** Nombre de la fila («Fila 2»), para nombrar un campo que no usa `KapiRepeaterCell`. */
  rowLabel: string;
  /** El repetidor está deshabilitado: para los campos que no son controles nativos. */
  disabled: boolean;
};

export type KapiRepeaterProps<Row> = {
  /** Controlado: las filas. */
  value?: readonly Row[] | undefined;
  /** No controlado: filas iniciales. @default [] */
  defaultValue?: readonly Row[] | undefined;
  /** Recibe la lista completa después de agregar, quitar o cambiar una fila. */
  onChange?: ((rows: Row[]) => void) | undefined;
  /**
   * Clave estable de cada fila. Sin ella el repetidor genera una por fila al crearla, que acompaña a
   * la fila mientras se agregan y se quitan desde el propio control; pásala si la app reordena o
   * reemplaza las filas por fuera.
   */
  getRowId?: ((row: Row, index: number) => string) | undefined;
  /**
   * Dibuja los campos de una fila, uno por columna y en su orden. Cada hijo directo es una celda;
   * con `columns`, envuelve cada campo en `KapiRepeaterCell` para que el rótulo de la columna lo nombre.
   */
  renderRow: (row: Row, context: KapiRepeaterRowContext<Row>) => ReactNode;
  /** La fila nueva de «Agregar fila». */
  createRow: () => Row;
  /** Mínimo de filas: en el mínimo no se puede quitar. No agrega filas por su cuenta. */
  min?: number | undefined;
  /** Máximo de filas: en el máximo no se puede agregar. */
  max?: number | undefined;
  /**
   * Columnas: dibujan la fila de encabezado y alinean filas y totales cuando hay ancho. Su `label`
   * nombra cada campo envuelto en `KapiRepeaterCell` y es el rótulo visible cuando la fila se apila.
   * Sin `columns` los campos se reparten en partes iguales y llevan su propia etiqueta.
   */
  columns?: readonly KapiRepeaterColumn[] | undefined;
  /**
   * Pie con los totales: un nodo o una función de las filas. Un `KapiRepeaterTotal` con `column`
   * queda bajo esa columna cuando hay ancho.
   */
  footer?: ReactNode | ((rows: readonly Row[]) => ReactNode) | undefined;
  /** Texto del botón de agregar. Gana sobre `labels.add` («Agregar fila»). */
  addLabel?: ReactNode | undefined;
  /**
   * Enter en el último campo de texto de la última fila agrega una fila. Sin la prop, Enter no agrega
   * nada: hace lo que haga el formulario.
   * @default false
   */
  addOnEnter?: boolean | undefined;
  /** Nombre del grupo (la `<legend>` del `<fieldset>`). Sin él, nómbralo con `aria-label`. */
  label?: ReactNode | undefined;
  /** Agrega el asterisco de obligatorio al nombre del grupo. */
  required?: boolean | undefined;
  /** Ayuda del grupo, atada a él por `aria-describedby`. */
  help?: ReactNode | undefined;
  /** Dónde va la ayuda: `below` bajo las filas, `above` entre el nombre y las filas. @default "below" */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /** Tamaño del nombre del grupo, en la escala compartida; escalan con él su espacio y la ayuda. @default "md" */
  labelSize?: KapiSize | undefined;
  /** El motivo por el que el grupo está mal (los totales no cierran): lo marca inválido, con `role="alert"`. */
  error?: ReactNode | undefined;
  /** Con `false` el `error` no lleva `role="alert"`: para un formulario con `KapiErrorSummary`. @default true */
  errorAnnounce?: boolean | undefined;
  /** Marca el grupo inválido (`aria-invalid`). */
  invalid?: boolean | undefined;
  /** Deshabilita los campos nativos de las filas y los botones de agregar y quitar. */
  disabled?: boolean | undefined;
  /** Textos fijos (agregar, quitar, nombre de fila, anuncios y total). */
  labels?: KapiLabelsOverride<KapiRepeaterLabels> | undefined;
  /** Clases por parte: `classNames={{ row: "mi-fila" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiRepeaterClassNames | undefined;
  /** Clase del `<fieldset>` raíz. */
  className?: string | undefined;
  /** Estilos en línea del `<fieldset>` raíz. */
  style?: CSSProperties | undefined;
  /** `id` del `<fieldset>` raíz. */
  id?: string | undefined;
  /** Nombre accesible del grupo cuando no hay `label`. */
  "aria-label"?: string | undefined;
  /** Ref al `<fieldset>` raíz. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
};

type RepeaterContextValue = {
  columns: readonly KapiRepeaterColumn[] | undefined;
  /** `labels.total` as the repeater resolved it, so its `labels` prop reaches the totals. */
  totalLabel: string;
  /** The repeater's `classNames`, so `cell` and the total parts are reachable from the root too. */
  classNames: KapiRepeaterClassNames | undefined;
};
const RepeaterContext = createContext<RepeaterContextValue | null>(null);

/** `--kapi-repeater-col`: the grid line of a cell or a total when the rows are laid out as a grid. */
const columnStyle = (index: number | null, style: CSSProperties | undefined): CSSProperties | undefined =>
  index === null ? style : ({ ...style, "--kapi-repeater-col": index } as CSSProperties);

/** Inputs where Enter has no meaning of its own, so `addOnEnter` may take it. */
const NOT_TEXT_INPUT = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit"
]);

export type KapiRepeaterCellProps = Omit<KapiFieldProps, "label"> & {
  /** `id` de la columna de `columns`: su rótulo nombra el campo y se ve cuando la fila se apila. */
  column: string;
};

/**
 * Celda de una fila de `KapiRepeater`: un `KapiField` cuyo rótulo es el de la columna. Con ancho el
 * rótulo queda sólo para lectores de pantalla (lo muestra el encabezado); apilada, se ve.
 */
export const KapiRepeaterCell = ({ column, className, style, children, ...rest }: KapiRepeaterCellProps) => {
  const context = useContext(RepeaterContext);
  const index = repeaterColumnIndex(context?.columns, column);
  const label = index === null ? undefined : context?.columns?.[index - 1]?.label;
  return (
    <KapiField
      {...rest}
      label={label}
      {...slot(REPEATER_SLOTS, "cell", context?.classNames, className)}
      style={columnStyle(index, style)}
    >
      {children}
    </KapiField>
  );
};

export type KapiRepeaterTotalProps = {
  /** `id` de la columna bajo la que queda el total cuando hay ancho. Sin ella va al final del pie. */
  column?: string | undefined;
  /** Rótulo del total. Gana sobre el `labels.total` del repetidor («Total»); `null` no lo dibuja. */
  label?: ReactNode | undefined;
  /** El valor ya formateado. */
  children?: ReactNode;
  /** Clase del total. */
  className?: string | undefined;
  /** Estilos en línea del total. */
  style?: CSSProperties | undefined;
  /** `id` del total. */
  id?: string | undefined;
  /** Ref al elemento del total. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Un total del pie de `KapiRepeater`: rótulo y valor, alineado con su columna cuando hay ancho. */
export const KapiRepeaterTotal = ({
  column,
  label,
  children,
  className,
  style,
  id,
  ref
}: KapiRepeaterTotalProps) => {
  const tx = useLabels("repeater", DEFAULT_REPEATER_LABELS);
  const context = useContext(RepeaterContext);
  const index = column === undefined ? null : repeaterColumnIndex(context?.columns, column);
  const shownLabel = label === undefined ? (context?.totalLabel ?? tx.total) : label;
  return (
    <div
      ref={ref}
      id={id}
      {...slot(REPEATER_SLOTS, "total", context?.classNames, className)}
      style={columnStyle(index, style)}
    >
      {shownLabel != null && (
        <span {...slot(REPEATER_SLOTS, "totalLabel", context?.classNames)}>{shownLabel}</span>
      )}
      <span {...slot(REPEATER_SLOTS, "totalValue", context?.classNames)}>{children}</span>
    </div>
  );
};

/**
 * Filas repetibles con totales: una lista de filas con los mismos campos, agregar y quitar, y un pie.
 * Es la cáscara (layout, foco, anuncios y nombres accesibles), no un motor de formularios: los campos
 * los dibuja `renderRow`, llevan su propio `name` y la validación es de la app.
 *
 * ```tsx
 * <KapiRepeater
 *   label="Imputaciones"
 *   columns={[{ id: "account", label: "Cuenta" }, { id: "amount", label: "Importe", width: 140 }]}
 *   value={rows}
 *   onChange={setRows}
 *   createRow={() => ({ account: "", amount: "" })}
 *   renderRow={(row, { update }) => (
 *     <>
 *       <KapiRepeaterCell column="account">
 *         <KapiInput value={row.account} onChange={(e) => update({ account: e.target.value })} />
 *       </KapiRepeaterCell>
 *       <KapiRepeaterCell column="amount">
 *         <KapiInput value={row.amount} onChange={(e) => update({ amount: e.target.value })} />
 *       </KapiRepeaterCell>
 *     </>
 *   )}
 *   footer={(rows) => <KapiRepeaterTotal column="amount">{sum(rows)}</KapiRepeaterTotal>}
 * />
 * ```
 */
export const KapiRepeater = <Row,>({
  value,
  defaultValue,
  onChange,
  getRowId,
  renderRow,
  createRow,
  min,
  max,
  columns,
  footer,
  addLabel,
  addOnEnter = false,
  label,
  required,
  help,
  helpPosition,
  labelSize,
  error,
  errorAnnounce,
  invalid,
  disabled = false,
  labels,
  classNames,
  className,
  style,
  id,
  "aria-label": ariaLabel,
  ref
}: KapiRepeaterProps<Row>) => {
  const tx = useLabels("repeater", DEFAULT_REPEATER_LABELS, labels);
  const [rows, setRows] = useControllableState<readonly Row[], Row[]>(value, defaultValue ?? [], onChange);
  const [announcement, setAnnouncement] = useState("");
  const rowsRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  // Generated keys: one per row, created once and carried along while rows are added and removed
  // from here, so a row keeps its DOM (and its focus) when another one goes away.
  const baseId = useId();
  const nextId = useRef(0);
  const ids = useRef<readonly string[]>([]);
  ids.current = reconcileRowIds(ids.current, rows.length, () => `${baseId}-row-${nextId.current++}`);
  const rowKey = (row: Row, index: number) => getRowId?.(row, index) ?? ids.current[index]!;

  // Focus moves once the rows it refers to are in the DOM: `position` is the place inside the row.
  const pendingFocus = useRef<(KapiRepeaterFocusTarget & { position?: number }) | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target.kind === "add") {
      addRef.current?.focus();
      return;
    }
    const items = focusableWithin(rowsRef.current?.children[target.index] ?? null);
    (items[Math.min(target.position ?? 0, items.length - 1)] ?? addRef.current)?.focus();
  });

  const canAdd = !disabled && canAddRow(rows.length, max);
  const canRemove = !disabled && canRemoveRow(rows.length, min);

  const add = () => {
    if (!canAdd) return;
    const next = addRow(rows, createRow(), max);
    pendingFocus.current = { kind: "row", index: next.length - 1, position: 0 };
    setAnnouncement(tx.added(next.length, next.length));
    setRows([...next]);
  };

  const remove = (index: number) => {
    if (!canRemove) return;
    const next = removeRow(rows, index, min);
    if (next === rows) return;
    const rowElement = rowsRef.current?.children[index] ?? null;
    const items = focusableWithin(rowElement);
    const position = items.indexOf(activeElementOf(rowElement) as HTMLElement);
    // Focus outside the row (a pointer that does not focus buttons): the place of the remove button.
    pendingFocus.current = {
      ...focusAfterRemove(index, next.length),
      position: position < 0 ? Number.MAX_SAFE_INTEGER : position
    };
    ids.current = ids.current.filter((_, i) => i !== index);
    setAnnouncement(tx.removed(index + 1, next.length));
    setRows([...next]);
  };

  const update = (index: number, change: Partial<Row> | Row) => {
    const next = updateRow(rows, index, change);
    if (next !== rows) setRows([...next]);
  };

  const handleRowsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!addOnEnter || !canAdd || event.key !== "Enter" || event.defaultPrevented) return;
    if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing)
      return;
    const target = event.target as HTMLElement;
    if (target.tagName !== "INPUT" || NOT_TEXT_INPUT.has((target as HTMLInputElement).type)) return;
    // An open combobox uses Enter to pick its active option.
    if (target.getAttribute("aria-expanded") === "true") return;
    const lastRow = rowsRef.current?.lastElementChild ?? null;
    const fields = focusableWithin(lastRow?.querySelector(':scope > [data-slot="repeater-fields"]') ?? null);
    if (fields[fields.length - 1] !== target) return;
    event.preventDefault();
    add();
  };

  const context = useMemo<RepeaterContextValue>(
    () => ({ columns, totalLabel: tx.total, classNames }),
    [columns, tx.total, classNames]
  );
  const hasColumns = columns !== undefined && columns.length > 0;
  const rootStyle = hasColumns
    ? ({ ...style, "--kapi-repeater-cols": repeaterTemplate(columns) } as CSSProperties)
    : style;
  const footerNode = typeof footer === "function" ? footer(rows) : footer;

  return (
    <KapiFieldset
      ref={ref}
      id={id}
      legend={label}
      required={required}
      help={help}
      helpPosition={helpPosition}
      labelSize={labelSize}
      error={error}
      errorAnnounce={errorAnnounce}
      invalid={invalid}
      disabled={disabled}
      aria-label={ariaLabel}
      {...slot(REPEATER_SLOTS, "root", classNames, hasColumns && "kapi-repeater--columns", className)}
      style={rootStyle}
    >
      <RepeaterContext.Provider value={context}>
        <div {...slot(REPEATER_SLOTS, "body", classNames)}>
          {hasColumns && (
            // Decorative: every field is already named by its column through `KapiRepeaterCell`.
            <div {...slot(REPEATER_SLOTS, "header", classNames)} aria-hidden="true">
              {columns.map((column) => (
                <span key={column.id} {...slot(REPEATER_SLOTS, "headerCell", classNames)}>
                  {column.label}
                </span>
              ))}
            </div>
          )}
          <div ref={rowsRef} {...slot(REPEATER_SLOTS, "rows", classNames)} onKeyDown={handleRowsKeyDown}>
            {rows.map((row, index) => {
              const rowLabel = tx.row(index + 1);
              return (
                <div
                  key={rowKey(row, index)}
                  role="group"
                  aria-label={rowLabel}
                  {...slot(REPEATER_SLOTS, "row", classNames)}
                >
                  <div {...slot(REPEATER_SLOTS, "fields", classNames)}>
                    {renderRow(row, {
                      index,
                      update: (change) => update(index, change),
                      remove: () => remove(index),
                      rowLabel,
                      disabled
                    })}
                  </div>
                  <KapiButton
                    variant="ghost"
                    iconOnly
                    aria-label={tx.removeRow(index + 1)}
                    disabled={!canRemove}
                    onClick={() => remove(index)}
                    {...slot(REPEATER_SLOTS, "remove", classNames)}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </KapiButton>
                </div>
              );
            })}
          </div>
          {footerNode != null && footerNode !== false && (
            <div {...slot(REPEATER_SLOTS, "footer", classNames)}>{footerNode}</div>
          )}
          <div {...slot(REPEATER_SLOTS, "actions", classNames)}>
            <KapiButton
              ref={addRef}
              variant="ghost"
              size="sm"
              icon={<Plus size={16} aria-hidden="true" />}
              disabled={!canAdd}
              onClick={add}
              {...slot(REPEATER_SLOTS, "add", classNames)}
            >
              {addLabel ?? tx.add}
            </KapiButton>
          </div>
          <span className="kapi-sr-only" role="status" aria-live="polite">
            {announcement}
          </span>
        </div>
      </RepeaterContext.Provider>
    </KapiFieldset>
  );
};
