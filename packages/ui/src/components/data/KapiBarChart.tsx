import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiSegmented, type KapiSegmentedItem } from "../inputs/KapiSegmented";
import { KapiTooltip } from "../overlays/KapiTooltip";
import type { KapiLabelsOverride } from "../labelsLogic";
import { SERIES_SLOTS } from "../../hooks/themeDeriveLogic";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import {
  barHeight,
  barScale,
  barTickLabel,
  barValueLabelPredicate,
  type KapiBarValueLabels
} from "./barChartLogic";
import "./KapiBarChart.css";

/** Una serie del gráfico: un valor por categoría, en el mismo orden que `categories`. */
export type KapiBarChartSeries = {
  /** Id estable de la serie; es la clave de React y el id de la fila en la tabla. */
  id: string;
  /** Nombre que se muestra en la leyenda y en la tabla. */
  label: string;
  /**
   * Un valor por categoría. Si faltan valores, esas categorías quedan en cero; si sobran, se
   * ignoran. Un negativo se lee como cero: este gráfico ancla en cero y no tiene dirección
   * hacia abajo.
   */
  values: readonly number[];
};

/** Textos propios del gráfico. */
export type KapiBarChartLabels = {
  /** Opción que muestra el gráfico. */
  chartView: string;
  /** Opción que muestra la tabla con los mismos datos. */
  tableView: string;
  /** Nombre del selector de vista. */
  view: string;
  /** Encabezado de la primera columna de la tabla. */
  series: string;
  /** Qué se dice cuando no hay ninguna serie con datos. */
  empty: string;
  /** Cómo se describe el gráfico para quien no lo ve; `{series}` y `{categories}` se reemplazan. */
  summary: string;
};

export const DEFAULT_BAR_CHART_LABELS: KapiBarChartLabels = {
  chartView: "Gráfico",
  tableView: "Tabla",
  view: "Vista de los datos",
  series: "Serie",
  empty: "Sin datos para mostrar",
  summary:
    "Gráfico de barras con {series} series en {categories} categorías. Cambiá a la vista de tabla para leer los valores."
};

/** Cuál de las dos vistas se está mostrando. */
export type KapiBarChartView = "chart" | "table";

export type KapiBarChartProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
  /** Etiquetas del eje horizontal: una por grupo de barras. */
  categories: readonly string[];
  /** Series a dibujar. El color sale del slot N de la paleta de datos, en orden y sin ciclar. */
  series: readonly KapiBarChartSeries[];
  /**
   * Título visible. Sin título hay que pasar `aria-label`: un gráfico sin nombre no se puede
   * anunciar ni encontrar.
   */
  title?: ReactNode;
  /** Pasos del eje vertical sobre el cero. @default 4 */
  tickCount?: number;
  /**
   * Qué barras llevan su valor escrito encima. `auto` las escribe todas mientras sean pocas y
   * arriba de ahí sólo la más alta; `max` siempre sólo la más alta; `none` ninguna, y el número
   * queda en el eje, el tooltip y la tabla. `all` las escribe todas: úsalo con muy pocas barras,
   * porque una etiqueta al lado de cada marca deja de leerse. @default "auto"
   */
  values?: KapiBarValueLabels;
  /** Vista mostrada, si la controla el consumidor. */
  view?: KapiBarChartView;
  /** Vista inicial cuando el componente la maneja solo. @default "chart" */
  defaultView?: KapiBarChartView;
  /** Avisa que se cambió de vista. */
  onViewChange?: (view: KapiBarChartView) => void;
  /** Textos propios; pisan al provider y a los defaults. */
  labels?: KapiLabelsOverride<KapiBarChartLabels>;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement>;
};

const valueAt = (series: KapiBarChartSeries, index: number): number => series.values[index] ?? 0;

/**
 * Gráfico de barras agrupadas.
 *
 * Trae la vista de tabla incorporada y **no es decorativa**: tres slots de la paleta clara quedan
 * abajo de 3:1 contra la card, así que el color solo no alcanza para leer el gráfico. La tabla es
 * el canal que lo arregla, y por eso el selector de vista está siempre y no se puede sacar.
 *
 * El plot es `role="img"` con un resumen: sus barras son píxeles y los valores viven en la tabla,
 * que es lo que un lector de pantalla recorre. El tooltip de cada barra es para quien ve el
 * gráfico y usa el mouse.
 */
export function KapiBarChart({
  categories,
  series,
  title,
  tickCount = 4,
  values = "auto",
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  className,
  ref,
  ...rest
}: KapiBarChartProps) {
  const text = useLabels("barChart", DEFAULT_BAR_CHART_LABELS, labels);
  const [ownView, setOwnView] = useState<KapiBarChartView>(defaultView);
  const titleId = useId();
  const current = view ?? ownView;

  const setView = (next: KapiBarChartView) => {
    if (view === undefined) setOwnView(next);
    onViewChange?.(next);
  };

  const shown = series.slice(0, SERIES_SLOTS);
  // Una novena serie no inventa color ni desaparece en silencio: la paleta tiene ocho slots de
  // orden fijo, y quien pasó nueve tiene que decidir qué hacer con la que sobra (agruparla en
  // "otros", separar el gráfico). En desarrollo se avisa una vez; en producción no molesta.
  if (series.length > SERIES_SLOTS && process.env.NODE_ENV !== "production") {
    console.warn(
      `KapiBarChart: ${series.length} series y la paleta tiene ${SERIES_SLOTS} slots. ` +
        `Se dibujan las primeras ${SERIES_SLOTS}; agrupá el resto en vez de perderlo.`
    );
  }
  const all = shown.flatMap((s) => categories.map((_, i) => valueAt(s, i)));
  const { max, ticks } = barScale(all, tickCount);
  const empty = shown.length === 0 || categories.length === 0;
  // `all` va serie por serie, así que el índice plano de una barra es slot * categorías + i.
  const labelled = barValueLabelPredicate(all, values);

  const summary = text.summary
    .replace("{series}", String(shown.length))
    .replace("{categories}", String(categories.length));

  return (
    <div
      {...rest}
      ref={ref}
      className={["kapi-barchart", className].filter(Boolean).join(" ")}
      // El rol va DESPUÉS del spread a propósito: la convención del repo es que `{...rest}` no
      // pise rol, ARIA ni handlers propios. Que un gráfico sea un `group` es parte de su
      // contrato, no una preferencia del que lo usa.
      role="group"
      // Spread condicional y no `undefined` explícito: sin título, pasar la prop en `undefined`
      // después de `{...rest}` le borraría al consumidor su propio `aria-labelledby`.
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <div className="kapi-barchart__head">
        {title ? (
          <div className="kapi-barchart__title" id={titleId}>
            {title}
          </div>
        ) : null}
        <KapiSegmented
          aria-label={text.view}
          items={
            [
              { id: "chart", label: text.chartView },
              { id: "table", label: text.tableView }
            ] satisfies KapiSegmentedItem<KapiBarChartView>[]
          }
          value={current}
          onChange={setView}
        />
      </div>

      {empty ? (
        <p className="kapi-barchart__empty kapi-muted">{text.empty}</p>
      ) : current === "table" ? (
        <div className="kapi-barchart__tablewrap">
          <table className="kapi-barchart__table">
            <thead>
              <tr>
                <th scope="col">{text.series}</th>
                {categories.map((category, i) => (
                  <th key={`${category}-${i}`} scope="col">
                    {category}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((s, slot) => (
                <tr key={s.id}>
                  <th scope="row">
                    <span className="kapi-barchart__serie">
                      <span
                        className="kapi-barchart__swatch"
                        style={{ background: `var(--kapi-series-${slot + 1})` }}
                      />
                      {s.label}
                    </span>
                  </th>
                  {categories.map((category, i) => (
                    <td key={`${category}-${i}`}>{formatDataValue(valueAt(s, i))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {shown.length > 1 ? (
            <ul className="kapi-barchart__legend">
              {shown.map((s, slot) => (
                <li key={s.id} className="kapi-barchart__legenditem">
                  <span
                    className="kapi-barchart__swatch"
                    style={{ background: `var(--kapi-series-${slot + 1})` }}
                  />
                  {s.label}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="kapi-barchart__plot" role="img" aria-label={summary}>
            <div className="kapi-barchart__axis">
              {ticks.map((tick) => (
                <div
                  key={tick}
                  className="kapi-barchart__tick"
                  style={{ bottom: `${barHeight(tick, max)}%` }}
                >
                  <span className="kapi-barchart__ticklabel">{barTickLabel(tick)}</span>
                </div>
              ))}
            </div>
            <div className="kapi-barchart__groups">
              {categories.map((category, i) => (
                <div key={`${category}-${i}`} className="kapi-barchart__group">
                  <div className="kapi-barchart__bars">
                    {shown.map((s, slot) => {
                      const value = valueAt(s, i);
                      return (
                        <KapiTooltip
                          key={s.id}
                          label={`${s.label} · ${category}: ${formatDataValue(value)}`}
                          className="kapi-barchart__slot"
                        >
                          <div
                            className="kapi-barchart__bar"
                            style={{
                              height: `${barHeight(value, max)}%`,
                              background: `var(--kapi-series-${slot + 1})`
                            }}
                          >
                            {labelled(slot * categories.length + i) ? (
                              <span className="kapi-barchart__value">{barTickLabel(value)}</span>
                            ) : null}
                          </div>
                        </KapiTooltip>
                      );
                    })}
                  </div>
                  <div className="kapi-barchart__cat">{category}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
