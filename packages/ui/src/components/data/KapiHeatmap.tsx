import { Fragment, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useChartTitleId, useChartView, type KapiChartView } from "./chartFrame";
import { KapiSegmented, type KapiSegmentedItem } from "../inputs/KapiSegmented";
import { heatLegendRanges, heatMax, heatStep } from "./heatmapLogic";
import "./KapiHeatmap.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { HEATMAP_SLOTS } from "./heatmapSlots";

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
    "Mapa de calor de {rows} filas por {columns} columnas. Cambia a la vista de tabla para leer los valores."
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
  /** Vista mostrada, si la controla el consumidor. */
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
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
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

  const summary = text.summary
    .replace("{rows}", String(rows.length))
    .replace("{columns}", String(columns.length));

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(HEATMAP_SLOTS, "root", classNames, className)}
      role="group"
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <div {...slot(HEATMAP_SLOTS, "head", classNames)}>
        {title ? (
          <div {...slot(HEATMAP_SLOTS, "title", classNames)} id={titleId}>
            {title}
          </div>
        ) : null}
        <KapiSegmented
          aria-label={text.view}
          items={
            [
              { id: "chart", label: text.chartView },
              { id: "table", label: text.tableView }
            ] satisfies KapiSegmentedItem<KapiChartView>[]
          }
          value={current}
          onChange={setView}
        />
      </div>

      {empty ? (
        <p {...slot(HEATMAP_SLOTS, "empty", classNames, "kapi-muted")}>{text.empty}</p>
      ) : current === "table" ? (
        <div {...slot(HEATMAP_SLOTS, "tablewrap", classNames)}>
          <table {...slot(HEATMAP_SLOTS, "table", classNames)}>
            <thead>
              <tr>
                <th scope="col">{text.rowHeader}</th>
                {columns.map((column, c) => (
                  <th key={`${column}-${c}`} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={`${row}-${r}`}>
                  <th scope="row">{row}</th>
                  {columns.map((column, c) => {
                    const v = valueAt(r, c);
                    return (
                      <td key={`${column}-${c}`}>
                        {v === undefined || !Number.isFinite(v) ? (
                          <span className="kapi-muted">{text.noData}</span>
                        ) : (
                          formatDataValue(v, formatLocale)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div {...slot(HEATMAP_SLOTS, "plot", classNames)} role="img" aria-label={summary}>
            <div
              {...slot(HEATMAP_SLOTS, "grid", classNames)}
              style={{ "--kapi-heatmap-cols": columns.length } as CSSProperties}
            >
              <span {...slot(HEATMAP_SLOTS, "corner", classNames)} />
              {columns.map((column, c) => (
                <span key={`col-${column}-${c}`} {...slot(HEATMAP_SLOTS, "colhead", classNames)}>
                  {column}
                </span>
              ))}
              {rows.map((row, r) => (
                <Fragment key={`row-${row}-${r}`}>
                  <span {...slot(HEATMAP_SLOTS, "rowhead", classNames)}>{row}</span>
                  {columns.map((column, c) => {
                    const v = valueAt(r, c);
                    const step = v === undefined ? 0 : heatStep(v, techo);
                    const texto =
                      v === undefined || !Number.isFinite(v) ? text.noData : formatDataValue(v, formatLocale);
                    return (
                      <KapiTooltip
                        key={`cell-${column}-${c}`}
                        label={`${row} · ${column}: ${texto}`}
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
                        />
                      </KapiTooltip>
                    );
                  })}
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
        </>
      )}
    </div>
  );
}
