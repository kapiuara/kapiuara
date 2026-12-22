import type { KapiClassNames } from "../slotCatalog";
import { joinClasses } from "../rootProps";
import { AlertTriangle } from "lucide-react";
import { useId, useRef, type FieldsetHTMLAttributes, type FocusEvent, type ReactNode, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import {
  assignRef,
  focusLeaves,
  joinIds,
  resolveFieldMessage,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import { FIELD_SLOTS } from "./fieldSlots";
import { present } from "./inputLogic";
import { KapiCheckbox } from "./KapiCheckbox";
import { fieldMessages } from "./KapiField";
import { KapiFieldset } from "./KapiFieldset";
import { KapiRadio } from "./KapiRadio";
import {
  chooseMatrixAnswer,
  matrixFieldName,
  matrixRowAnswers,
  toggleMatrixAnswer,
  type MatrixAnyValue,
  type MatrixMultiValue,
  type MatrixSingleValue
} from "./matrixLogic";
import { MATRIX_SLOTS } from "./matrixSlots";
import "./KapiMatrix.css";
import type { KapiSize } from "../scaleLogic";

/** Textos de `KapiMatrix` (clave `matrix`). */
export type KapiMatrixLabels = {
  /** Texto de la marca de una fila de `invalidRows`: lo lee el lector de pantalla junto con sus opciones. */
  invalidRow: string;
};

export const DEFAULT_MATRIX_LABELS: KapiMatrixLabels = {
  invalidRow: "Revisa esta fila"
};

/** Partes de `KapiMatrix` que acepta `classNames`. */
export type KapiMatrixClassNames = KapiClassNames<"matrix">;

/** Una fila de `KapiMatrix`: un enunciado a responder. */
export type KapiMatrixRow<RowId extends string = string> = {
  /** Id de la fila: es la clave de `value`. */
  id: RowId;
  /** Enunciado: encabezado de la fila. */
  label: ReactNode;
  /** Fila que no se puede responder. */
  disabled?: boolean | undefined;
};

/** Una columna de `KapiMatrix`: una opción de respuesta, la misma para todas las filas. */
export type KapiMatrixColumn<ColId extends string = string> = {
  /** Id de la columna: es lo que viaja en `value`. */
  id: ColId;
  /** Rótulo de la opción: encabezado de la columna y, en el ancho angosto, texto de cada opción. */
  label: ReactNode;
  /**
   * Aclaración del rótulo, en letra más chica: debajo de él en el encabezado y junto a él en el ancho
   * angosto. Para el texto de los extremos de una escala (`1` · «Muy malo»). Entra en el nombre de
   * cada opción, después del rótulo.
   */
  description?: ReactNode | undefined;
};

/** Valor de elección única: el id de la columna elegida por fila. Una fila que falta está sin responder. */
export type KapiMatrixSingleValue<RowId extends string = string, ColId extends string = string> = Partial<
  Record<RowId, ColId>
>;

/** Valor de elección múltiple: los ids de las columnas elegidas por fila. Una fila que falta está sin responder. */
export type KapiMatrixMultiValue<RowId extends string = string, ColId extends string = string> = Partial<
  Record<RowId, ColId[]>
>;

/** La celda que cambió: segundo argumento de `onChange`. */
export type KapiMatrixChange<RowId extends string = string, ColId extends string = string> = {
  /** Fila de la celda. */
  rowId: RowId;
  /** Columna de la celda. */
  columnId: ColId;
  /** Cómo quedó la celda: elegida o no (en elección única siempre `true`). */
  checked: boolean;
};

/** Elección única por fila (`multiple` omitido o `false`). */
export type KapiMatrixSingleProps<RowId extends string = string, ColId extends string = string> = {
  /** Una respuesta por fila (radios) u omitido. */
  multiple?: false | undefined;
  /** Controlado: la columna elegida por fila. */
  value?: Partial<Record<NoInfer<RowId>, NoInfer<ColId>>> | undefined;
  /** No controlado: la columna elegida por fila al empezar. */
  defaultValue?: Partial<Record<NoInfer<RowId>, NoInfer<ColId>>> | undefined;
  /** Recibe el valor completo y la celda que cambió. */
  onChange?:
    | ((value: KapiMatrixSingleValue<RowId, ColId>, change: KapiMatrixChange<RowId, ColId>) => void)
    | undefined;
};

/** Varias respuestas por fila (`multiple`). */
export type KapiMatrixMultiProps<RowId extends string = string, ColId extends string = string> = {
  /** Varias respuestas por fila (checkboxes). */
  multiple: true;
  /** Controlado: las columnas elegidas por fila, en el orden en que se eligieron. */
  value?: Partial<Record<NoInfer<RowId>, readonly NoInfer<ColId>[]>> | undefined;
  /** No controlado: las columnas elegidas por fila al empezar. */
  defaultValue?: Partial<Record<NoInfer<RowId>, readonly NoInfer<ColId>[]>> | undefined;
  /** Recibe el valor completo y la celda que cambió. Una fila sin elecciones sale del valor. */
  onChange?:
    ((value: KapiMatrixMultiValue<RowId, ColId>, change: KapiMatrixChange<RowId, ColId>) => void) | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<fieldset>`. */
export type KapiMatrixBaseProps<RowId extends string = string, ColId extends string = string> = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "onChange" | "defaultValue" | "name" | "disabled" | "onBlur"
> & {
  /** Filas, en orden: los enunciados. */
  rows: readonly KapiMatrixRow<RowId>[];
  /** Columnas, en orden: las opciones de respuesta. */
  columns: readonly KapiMatrixColumn<ColId>[];
  /**
   * Filas a marcar (p. ej. las obligatorias sin responder, con `unansweredRows`): `aria-invalid` en
   * la fila y en sus opciones, y una marca con ícono junto al enunciado.
   */
  invalidRows?: readonly NoInfer<RowId>[] | undefined;
  /**
   * Cómo se ve cada fila cuando la matriz no entra a lo ancho. `"list"`: una opción por renglón, con su
   * texto al lado. `"inline"`: las opciones en una línea, con el texto debajo de cada una; para
   * columnas de texto corto (una escala de 1 a 5), donde la lista triplica el alto. @default "list"
   */
  narrowLayout?: "list" | "inline" | undefined;
  /** Nombre para formularios nativos: cada fila envía sus columnas elegidas como `<name>[<rowId>]`. */
  name?: string | undefined;
  /** Deshabilita la matriz entera (cada fila también acepta `disabled`). */
  disabled?: boolean | undefined;
  /** Marca todas las opciones inválidas (`aria-invalid`). Para marcar filas sueltas, `invalidRows`. */
  invalid?: boolean | undefined;
  /** Pregunta obligatoria: asterisco en la leyenda y, en elección única, `required` en los radios de cada fila. */
  required?: boolean | undefined;
  /** Leyenda del grupo (`<legend>`): la pregunta. */
  label?: ReactNode | undefined;
  /** Ayuda bajo la tabla. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo el control, `above` entre la leyenda y el control. El mensaje de
   * `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la leyenda (la pregunta), en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Un error que React no pinta (`true`, `""`, `null`) no marca nada.
   */
  error?: ReactNode | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"`: sigue atado al grupo por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Se llama cuando el foco sale de la matriz entera (moverse entre celdas no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLFieldSetElement>) => void) | undefined;
  /** Textos propios (`invalidRow`); se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiMatrixLabels> | undefined;
  /** Clases por parte: `classNames={{ row: "mi-fila" }}`. Se suman a las propias. */
  classNames?: KapiMatrixClassNames | undefined;
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
};

/** Props de `KapiMatrix`. El tipo de `value` / `onChange` depende de `multiple`. */
export type KapiMatrixProps<
  RowId extends string = string,
  ColId extends string = string
> = KapiMatrixBaseProps<RowId, ColId> &
  (KapiMatrixSingleProps<RowId, ColId> | KapiMatrixMultiProps<RowId, ColId>);

/**
 * La aclaración de una columna. El espacio de adelante es texto, no margen: separa el rótulo de la
 * aclaración en el nombre accesible, que junta los dos tramos tal como están en el DOM.
 */
const columnDescription = (
  description: ReactNode,
  classNames: KapiMatrixClassNames | undefined
): ReactNode =>
  present(description) ? (
    <>
      {" "}
      <span {...slot(MATRIX_SLOTS, "columnDescription", classNames)}>{description}</span>
    </>
  ) : null;

type Stored = MatrixAnyValue<string, string>;
type Change = KapiMatrixChange<string, string>;

/**
 * Pregunta en grilla para cuestionarios: las filas son enunciados y las columnas las opciones de
 * respuesta, una por fila (radios) o varias con `multiple` (checkboxes). Es una tabla de verdad, con
 * encabezado por columna y por fila; cuando la propia matriz es angosta, cada fila pasa a ser un
 * bloque con el enunciado arriba y sus opciones listadas debajo, con el mismo DOM. El valor es un
 * registro por id de fila: la fila que falta está sin responder (`unansweredRows` las lista, para
 * `invalidRows`).
 */
export const KapiMatrix = <RowId extends string = string, ColId extends string = string>(
  props: KapiMatrixProps<RowId, ColId>
) => {
  const {
    rows,
    columns,
    multiple = false,
    value: valueProp,
    defaultValue,
    onChange,
    invalidRows,
    narrowLayout = "list",
    name,
    disabled = false,
    invalid,
    required = false,
    label,
    help,
    helpPosition,
    labelSize,
    error,
    errorAnnounce = true,
    onBlur,
    labels,
    className,
    classNames,
    ref,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const tx = useLabels("matrix", DEFAULT_MATRIX_LABELS, labels);
  const baseId = useId();
  // The cell that changed travels beside the value: the state hook only knows the value.
  const lastChange = useRef<Change | null>(null);
  const [value, setValue, , resetValue] = useControllableState<Stored>(
    valueProp,
    () => defaultValue ?? {},
    (next) => {
      const change = lastChange.current;
      if (change) (onChange as ((value: Stored, change: Change) => void) | undefined)?.(next, change);
    }
  );
  const formResetRef = useFormReset(resetValue);

  const choose = (rowId: string, columnId: string) => {
    if (multiple) {
      const next = toggleMatrixAnswer(value as MatrixMultiValue, rowId, columnId);
      lastChange.current = { rowId, columnId, checked: next[rowId]?.includes(columnId) ?? false };
      setValue(next);
      return;
    }
    const next = chooseMatrixAnswer(value as MatrixSingleValue, rowId, columnId);
    if (next === value) return;
    lastChange.current = { rowId, columnId, checked: true };
    setValue(next);
  };

  const {
    message,
    description,
    invalid: resolvedInvalid,
    status
  } = resolveFieldMessage(error, help, invalid, undefined);
  const helpId = present(message) ? `${baseId}-help` : undefined;
  const descriptionId = present(description) ? `${baseId}-desc` : undefined;
  const { above, below } = fieldMessages({
    message,
    description,
    status,
    helpId,
    descriptionId,
    hasError: present(error),
    helpPosition,
    errorAnnounce
  });
  const invalidSet = new Set<string>(invalidRows);

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (focusLeaves(event.relatedTarget, event.currentTarget)) onBlur?.(event);
  };

  const Control = multiple ? KapiCheckbox : KapiRadio;

  return (
    <KapiFieldset
      {...rest}
      labelSize={labelSize}
      {...slot(
        MATRIX_SLOTS,
        "root",
        classNames,
        joinClasses(narrowLayout === "inline" && "kapi-matrix--narrow-inline", className)
      )}
      ref={(node: HTMLFieldSetElement | null) => {
        formResetRef(node);
        assignRef(ref, node);
      }}
      disabled={disabled}
      aria-describedby={joinIds(describedBy, descriptionId, helpId)}
      onBlur={handleBlur}
      legend={
        label == null ? undefined : (
          <>
            {label}
            {required && (
              <span {...slot(FIELD_SLOTS, "required")} aria-hidden="true">
                {"*"}
              </span>
            )}
          </>
        )
      }
    >
      {above}
      {/* The roles repeat what the elements already are on purpose: the narrow layout turns the
          table into blocks with CSS, and a browser drops the implicit table roles from an element
          whose `display` is no longer a table one. Explicit roles keep one structure for both. */}
      <table role="table" {...slot(MATRIX_SLOTS, "table", classNames)}>
        <thead role="rowgroup" {...slot(MATRIX_SLOTS, "head", classNames)}>
          <tr role="row">
            <td role="cell" {...slot(MATRIX_SLOTS, "corner", classNames)} />
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                role="columnheader"
                {...slot(MATRIX_SLOTS, "columnHeader", classNames)}
              >
                {column.label}
                {columnDescription(column.description, classNames)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" {...slot(MATRIX_SLOTS, "body", classNames)}>
          {rows.map((row, rowIndex) => {
            const rowKey = `${baseId}-r${rowIndex}`;
            const rowLabelId = `${rowKey}-label`;
            const rowInvalid = invalidSet.has(row.id);
            const markId = rowInvalid ? `${rowKey}-mark` : undefined;
            const answers = matrixRowAnswers(value, row.id);
            // Radios group by `name` (arrows, one tab stop per row): without `name` each row gets its own.
            const fieldName =
              name === undefined ? (multiple ? undefined : rowKey) : matrixFieldName(name, row.id);
            return (
              <tr
                key={row.id}
                role="row"
                aria-invalid={rowInvalid || undefined}
                {...slot(MATRIX_SLOTS, "row", classNames)}
              >
                <th scope="row" role="rowheader" {...slot(MATRIX_SLOTS, "rowHeader", classNames)}>
                  <span id={rowLabelId} {...slot(MATRIX_SLOTS, "rowLabel", classNames)}>
                    {row.label}
                  </span>
                  {markId !== undefined && (
                    <span id={markId} {...slot(MATRIX_SLOTS, "mark", classNames)}>
                      <AlertTriangle size={14} strokeWidth={2.2} />
                      <span className="kapi-sr-only">{tx.invalidRow}</span>
                    </span>
                  )}
                </th>
                {columns.map((column, columnIndex) => {
                  const optionLabelId = `${rowKey}c${columnIndex}`;
                  return (
                    <td key={column.id} role="cell" {...slot(MATRIX_SLOTS, "cell", classNames)}>
                      <Control
                        {...(fieldName === undefined ? {} : { name: fieldName })}
                        value={column.id}
                        checked={answers.includes(column.id)}
                        disabled={disabled || row.disabled === true}
                        invalid={resolvedInvalid === true || rowInvalid}
                        required={!multiple && required}
                        aria-labelledby={`${rowLabelId} ${optionLabelId}`}
                        aria-describedby={markId}
                        onChange={() => choose(row.id, column.id)}
                        label={
                          <span id={optionLabelId} {...slot(MATRIX_SLOTS, "optionLabel", classNames)}>
                            {column.label}
                            {columnDescription(column.description, classNames)}
                          </span>
                        }
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {below}
    </KapiFieldset>
  );
};
