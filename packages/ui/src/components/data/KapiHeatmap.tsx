import { Fragment, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { ChartTableWrap } from "./ChartTableWrap";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useChartTitleId, useChartView, type KapiChartView } from "./chartFrame";
import { KapiSegmented, type KapiSegmentedItem } from "../inputs/KapiSegmented";
import { heatLegendRanges, heatMax, heatRowStats, heatStep } from "./heatmapLogic";
import "./KapiHeatmap.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { HEATMAP_SLOTS } from "./heatmapSlots";
import { lengthValue } from "../layout/layoutPrimitives";

/** Clases por parte del mapa de calor: `classNames={{ cell: "mi-clase" }}`. Se SUMAN a las propias. */
export type KapiHeatmapClassNames = KapiClassNames<"heatmap">;

/** Textos propios del heatmap. */
export type KapiHeatmapLabels = {
  /** Opción que muestra el mapa. */
  chartView: string;
  /** Opción que muestra la tabla. */
  tableView: string;
  /** Nombre del selector de vista. */
  view: string;
  /** Encabezado de la primera columna. */
  rowHeader: string;
  /** Qué se dice cuando no hay nada que dibujar. */
  empty: string;
  /** Qué dice una celda sin dato. */
  noData: string;
  /** Rótulo de la leyenda. */
  legend: string;
  /** Resumen para quien no lo ve; `{rows}` y `{columns}` se reemplazan. */
  summary: string;
  /** El mismo resumen cuando la tabla va debajo del mapa (`view="both"`) y no hay vista que cambiar. */
  summaryInline: string;
  /** Encabezado de la columna del valor por fila (`rowValue`), en el mapa y en la tabla. */
  rowValue: string;
};

export const DEFAULT_HEATMAP_LABELS: KapiHeatmapLabels = {
  chartView: "Mapa",
  tableView: "Tabla",
  view: "Vista de los datos",
  rowHeader: "Fila",
  empty: "Sin datos para mostrar",
  noData: "sin dato",
  legend: "Intensidad",
  summary:
    "Mapa de calor de {rows} filas por {columns} columnas. Cambia a la vista de tabla para leer los valores.",
  summaryInline:
    "Mapa de calor de {rows} filas por {columns} columnas. Los valores están en la tabla que sigue.",
  rowValue: "Total"
};

/** Lo que `rowValue` sabe de la fila cuyo valor está escribiendo. */
export type KapiHeatmapRow = {
  /** Índice de la fila, en el orden de `rows`. */
  index: number;
  /** La etiqueta de la fila. */
  label: string;
  /** Los valores que vinieron para la fila, tal cual. */
  values: readonly number[];
  /** La suma de sus valores. Una celda sin dato no suma. */
  total: number;
  /** Cuántas celdas de la fila tienen dato. */
  count: number;
  /** El promedio de las celdas con dato; `null` si la fila no tiene ninguna. */
  average: number | null;
};

/** Lo que `formatValue` sabe del valor que está escribiendo. */
export type KapiHeatmapValueContext = {
  /** Dónde se escribe: en la celda del mapa, en su tooltip o en la tabla. */
  place: "cell" | "tooltip" | "table";
  /** Índice de la fila, en el orden de `rows`. */
  rowIndex: number;
  /** La etiqueta de esa fila. */
  row: string;
  /** Índice de la columna, en el orden de `columns`. */
  columnIndex: number;
  /** La etiqueta de esa columna. */
  column: string;
};

export type KapiHeatmapProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
  /** Etiquetas de las filas, en orden. */
  rows: readonly string[];
  /** Etiquetas de las columnas, en orden. */
  columns: readonly string[];
  /**
   * Los valores, fila por fila. Lo que falte queda como **sin dato**, que se dibuja distinto de un
   * cero: un cero es información y un hueco no.
   */
  values: readonly (readonly number[])[];
  /** Título visible. Sin título hay que pasar `aria-label`. */
  title?: ReactNode;
  /**
   * Techo de la escala. Sin esto sale del mayor valor de la grilla; pasarlo sirve para comparar
   * dos mapas entre sí, que con techos distintos no se pueden comparar.
   */
  max?: number | undefined;
  /**
   * Cómo se escribe un valor, para mostrarlo tal como llegó: `(n) => `${n} %``. Se usa en el tooltip y
   * en la tabla, y además lo escribe en la celda, que sin esto es sólo color; `null` para
   * `place: "cell"` la deja así. Recibe el valor sin formatear y su contexto: ver
   * `KapiHeatmapValueContext`. Una celda sin dato no pasa por acá.
   */
  formatValue?: ((value: number, context: KapiHeatmapValueContext) => ReactNode) | undefined;
  /**
   * Un valor al final de cada fila: su total, su promedio, lo que la app decida escribir con lo que
   * recibe (`(row) => row.total`). Va en una columna propia del mapa y de la tabla, con el
   * encabezado `labels.rowValue` («Total» por defecto). Sin esto esa columna no existe.
   */
  rowValue?: ((row: KapiHeatmapRow) => ReactNode) | undefined;
  /**
   * Ancho de la columna de etiquetas de fila; un número son px. La etiqueta que no entra en ese
   * ancho sigue en otra línea y la fila crece con ella. @default 112
   */
  labelWidth?: number | string | undefined;
  /**
   * Vista mostrada, si la controla el consumidor. `both` dibuja el mapa con su tabla debajo y sin
   * selector de vista.
   */
  view?: KapiChartView | undefined;
  /** Vista inicial cuando el componente la maneja solo. @default "chart" */
  defaultView?: KapiChartView | undefined;
  /** Avisa que se cambió de vista. */
  onViewChange?: ((view: KapiChartView) => void) | undefined;
  /** Textos propios; pisan al provider y a los defaults. */
  labels?: KapiLabelsOverride<KapiHeatmapLabels> | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte, para tematizar sin tocar el CSS; se suman a las internas. */
  classNames?: KapiHeatmapClassNames | undefined;
};

const cellVars = (step: number): CSSProperties =>
  ({ "--kapi-chart-slot": step > 0 ? `var(--kapi-seq-${step})` : "transparent" }) as CSSProperties;

/**
 * Mapa de calor: magnitud en una grilla de dos dimensiones.
 *
 * Usa la rampa secuencial en **pasos discretos**, no un degradé. Un degradé se ve más fino pero no
 * se puede leer: nadie distingue el 62% del 67%, y su leyenda sería una barra continua que tampoco
 * se lee. Con pasos, la leyenda son cuadritos con su rango y el ojo compara contra ella.
 *
 * Igual que el resto de la familia, la vista de tabla no es opcional y el mapa es `role="img"`.
 */
export function KapiHeatmap({
  rows,
  columns,
  values,
  title,
  max,
  formatValue,
  rowValue,
  labelWidth,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
  style,
  ref,
  ...rest
}: KapiHeatmapProps) {
  const formatLocale = useKapiFormatLocale();
  const text = useLabels("heatmap", DEFAULT_HEATMAP_LABELS, labels);
  const titleId = useChartTitleId();
  const { current, setView } = useChartView(view, defaultView, onViewChange);

  const techo = max !== undefined && max > 0 ? max : heatMax(values);
  const empty = rows.length === 0 || columns.length === 0;
  const valueAt = (r: number, c: number): number | undefined => values[r]?.[c];

  const summary = (current === "both" ? text.summaryInline : text.summary)
    .replace("{rows}", String(rows.length))
    .replace("{columns}", String(columns.length));
  // The value at the end of a row, the same node for the map and for the table.
  const rowValueAt = (r: number): ReactNode =>
    rowValue?.({
      index: r,
      label: rows[r] as string,
      values: values[r] ?? [],
      ...heatRowStats(values[r], columns.length)
    });

  // The text of one value; `null` for a cell without data, which each place draws in its own way.
  const valueText = (r: number, c: number, place: KapiHeatmapValueContext["place"]): ReactNode => {
    const v = valueAt(r, c);
    if (v === undefined || !Number.isFinite(v)) return null;
    if (!formatValue) return place === "cell" ? null : formatDataValue(v, formatLocale);
    return formatValue(v, {
      place,
      rowIndex: r,
      row: rows[r] as string,
      columnIndex: c,
      column: columns[c] as string
    });
  };
  const hasData = (r: number, c: number): boolean => Number.isFinite(valueAt(r, c));

  const table = () => (
    <ChartTableWrap {...slot(HEATMAP_SLOTS, "tablewrap", classNames)} label={text.tableView}>
      <table {...slot(HEATMAP_SLOTS, "table", classNames)}>
        <thead>
          <tr>
            <th scope="col">{text.rowHeader}</th>
            {columns.map((column, c) => (
              <th key={`${column}-${c}`} scope="col">
                {column}
              </th>
            ))}
            {rowValue ? <th scope="col">{text.rowValue}</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={`${row}-${r}`}>
              <th scope="row">{row}</th>
              {columns.map((column, c) => {
                return (
                  <td key={`${column}-${c}`}>
                    {hasData(r, c) ? (
                      valueText(r, c, "table")
                    ) : (
                      <span className="kapi-muted">{text.noData}</span>
                    )}
                  </td>
                );
              })}
              {rowValue ? <td>{rowValueAt(r)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </ChartTableWrap>
  );

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(HEATMAP_SLOTS, "root", classNames, className)}
      role="group"
      {...(title ? { "aria-labelledby": titleId } : {})}
      // Data, like the cell variables: the width of the label column is the app's number.
      {...(labelWidth === undefined && style === undefined
        ? {}
        : {
            style: {
              ...style,
              ...(labelWidth === undefined ? {} : { "--kapi-heatmap-rowhead": lengthValue(labelWidth) })
            } as CSSProperties
          })}
    >
      {/* With `both` there is nothing to switch, so the switch goes; the head stays for the title. */}
      {title || current !== "both" ? (
        <div {...slot(HEATMAP_SLOTS, "head", classNames)}>
          {title ? (
            <div {...slot(HEATMAP_SLOTS, "title", classNames)} id={titleId}>
              {title}
            </div>
          ) : null}
          {current !== "both" ? (
            <KapiSegmented
              aria-label={text.view}
              items={
                [
                  { id: "chart", label: text.chartView },
                  { id: "table", label: text.tableView }
                ] satisfies KapiSegmentedItem<Exclude<KapiChartView, "both">>[]
              }
              value={current}
              onChange={setView}
            />
          ) : null}
        </div>
      ) : null}

      {empty ? (
        <p {...slot(HEATMAP_SLOTS, "empty", classNames, "kapi-muted")}>{text.empty}</p>
      ) : current === "table" ? (
        table()
      ) : (
        <>
          <div {...slot(HEATMAP_SLOTS, "plot", classNames)} role="img" aria-label={summary}>
            <div
              {...slot(
                HEATMAP_SLOTS,
                "grid",
                classNames,
                rowValue && "kapi-heatmap__grid--rowvalue",
                formatValue && "kapi-heatmap__grid--values"
              )}
              style={{ "--kapi-heatmap-cols": columns.length } as CSSProperties}
            >
              <span {...slot(HEATMAP_SLOTS, "corner", classNames)} />
              {columns.map((column, c) => (
                <span key={`col-${column}-${c}`} {...slot(HEATMAP_SLOTS, "colhead", classNames)}>
                  {column}
                </span>
              ))}
              {rowValue ? (
                <span {...slot(HEATMAP_SLOTS, "rowvaluehead", classNames)}>{text.rowValue}</span>
              ) : null}
              {rows.map((row, r) => (
                <Fragment key={`row-${row}-${r}`}>
                  <span {...slot(HEATMAP_SLOTS, "rowhead", classNames)}>{row}</span>
                  {columns.map((column, c) => {
                    const v = valueAt(r, c);
                    const step = v === undefined ? 0 : heatStep(v, techo);
                    const texto = hasData(r, c) ? valueText(r, c, "tooltip") : text.noData;
                    const written = valueText(r, c, "cell");
                    return (
                      <KapiTooltip
                        key={`cell-${column}-${c}`}
                        // A plain value keeps the label a string, which is what the tooltip can
                        // measure to pick its side.
                        label={
                          typeof texto === "string" ? (
                            `${row} · ${column}: ${texto}`
                          ) : (
                            <>
                              {row} · {column}: {texto}
                            </>
                          )
                        }
                        className="kapi-heatmap__cellwrap"
                      >
                        <span
                          {...slot(
                            HEATMAP_SLOTS,
                            "cell",
                            classNames,
                            step === 0 && "kapi-heatmap__cell--empty"
                          )}
                          style={cellVars(step)}
                        >
                          {written === null ||
                          written === undefined ||
                          typeof written === "boolean" ? null : (
                            <span {...slot(HEATMAP_SLOTS, "value", classNames)}>{written}</span>
                          )}
                        </span>
                      </KapiTooltip>
                    );
                  })}
                  {rowValue ? (
                    <span {...slot(HEATMAP_SLOTS, "rowvalue", classNames)}>{rowValueAt(r)}</span>
                  ) : null}
                </Fragment>
              ))}
            </div>
          </div>

          <ul {...slot(HEATMAP_SLOTS, "legend", classNames)} aria-label={text.legend}>
            {heatLegendRanges(techo).map(([desde, hasta], i) => (
              <li key={desde} {...slot(HEATMAP_SLOTS, "legenditem", classNames)}>
                <span {...slot(HEATMAP_SLOTS, "swatch", classNames)} style={cellVars(i + 1)} />
                {formatDataValue(Math.round(desde), formatLocale)}–
                {formatDataValue(Math.round(hasta), formatLocale)}
              </li>
            ))}
          </ul>
          {current === "both" ? table() : null}
        </>
      )}
    </div>
  );
}
