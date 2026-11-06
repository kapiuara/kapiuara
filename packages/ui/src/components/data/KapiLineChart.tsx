import { type HTMLAttributes, type ReactNode, type Ref } from "react";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { SERIES_SLOTS } from "../../hooks/themeDeriveLogic";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import {
  KapiChartFrame,
  chartSummary,
  useChartLabels,
  useChartTitleId,
  useChartView,
  chartVars,
  withChartUnit,
  type KapiChartLabels,
  type KapiChartUnit,
  type KapiChartView
} from "./chartFrame";
import { barHeight, barScale, barTickLabel } from "./barChartLogic";
import { areaPath, lineEndpoint, linePath, linePoints } from "./lineChartLogic";
import "./KapiLineChart.css";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";

/** Una serie de la línea: un valor por categoría, en el mismo orden que `categories`. */
export type KapiLineChartSeries = {
  /** Id estable de la serie; clave de React y de la fila en la tabla. */
  id: string;
  /** Nombre en la leyenda, en la tabla y en la etiqueta del extremo. */
  label: string;
  /** Un valor por categoría. Lo que falte queda en cero; lo que sobre se ignora. */
  values: readonly number[];
};

export type KapiLineChartProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
  /** Etiquetas del eje horizontal, en orden. Normalmente tiempo. */
  categories: readonly string[];
  /** Series a dibujar. El color sale del slot N de la paleta de datos, en orden y sin ciclar. */
  series: readonly KapiLineChartSeries[];
  /** Título visible. Sin título hay que pasar `aria-label`. */
  title?: ReactNode;
  /** Pasos del eje vertical sobre el cero. @default 4 */
  tickCount?: number | undefined;
  /**
   * Rellena el área bajo la línea. **Sólo con una serie**: dos áreas superpuestas se tapan y
   * dejan de poder compararse, así que con más de una se ignora y quedan las líneas.
   * @default false
   */
  area?: boolean | undefined;
  /**
   * La unidad del valor: `(n) => `$ ${n}`` para una moneda, `(n) => `${n} %`` para un porcentaje.
   *
   * Se aplica en los CUATRO lugares donde el gráfico escribe un número —eje, etiqueta sobre la
   * marca, tooltip y tabla— para que digan todos lo mismo. Recibe el texto ya formateado y no el
   * número, porque el eje abrevia y la tabla no, y esa diferencia es del gráfico: ver
   * `KapiChartUnit`. Sin esta prop el número sale pelado, que es lo correcto para una cantidad.
   */
  unit?: KapiChartUnit | undefined;
  /** Vista mostrada, si la controla el consumidor. */
  view?: KapiChartView | undefined;
  /** Vista inicial cuando el componente la maneja solo. @default "chart" */
  defaultView?: KapiChartView | undefined;
  /** Avisa que se cambió de vista. */
  onViewChange?: ((view: KapiChartView) => void) | undefined;
  /** Textos propios; pisan al provider y a los defaults. */
  labels?: KapiLabelsOverride<KapiChartLabels> | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Hasta acá el nombre de la serie va escrito en su extremo; pasando esto, sólo leyenda. */
const ENDPOINT_LABEL_MAX_SERIES = 4;

/**
 * Gráfico de líneas, para tendencia en el tiempo.
 *
 * Los trazos van en un SVG con `viewBox` de 0 a 100 y `preserveAspectRatio="none"`, así se
 * estiran a cualquier caja sin medirla; el ancho del trazo lo salva `vector-effect`. Todo lo que
 * tiene forma propia —los puntos y cada texto— es HTML posicionado en porcentajes, porque dentro
 * de ese SVG un círculo saldría ovalado y la tipografía deformada.
 *
 * Igual que las barras: la vista de tabla no es opcional, y el plot es `role="img"`.
 */
export function KapiLineChart({
  categories,
  series,
  title,
  tickCount = 4,
  area = false,
  unit,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  className,
  ref,
  ...rest
}: KapiLineChartProps) {
  const formatLocale = useKapiFormatLocale();
  const text = useChartLabels(labels);
  const titleId = useChartTitleId();
  const { current, setView } = useChartView(view, defaultView, onViewChange);

  const shown = series.slice(0, SERIES_SLOTS);
  if (series.length > SERIES_SLOTS && process.env.NODE_ENV !== "production") {
    console.warn(
      `KapiLineChart: ${series.length} series y la paleta tiene ${SERIES_SLOTS} slots. ` +
        `Se dibujan las primeras ${SERIES_SLOTS}; agrupá el resto en vez de perderlo.`
    );
  }

  const valueAt = (slot: number, i: number): number => shown[slot]?.values[i] ?? 0;
  const all = shown.flatMap((s) => categories.map((_, i) => s.values[i] ?? 0));
  const { max, ticks } = barScale(all, tickCount);
  const puntos = shown.map((s) => linePoints(s.values, max, categories.length));
  // El área es para UNA serie: dos rellenos encima se tapan y dejan de compararse.
  const fill = area && shown.length === 1;
  const endpointLabels = shown.length > 1 && shown.length <= ENDPOINT_LABEL_MAX_SERIES;

  const summary = chartSummary(text.kindLine, text, shown.length, categories.length);

  return (
    <div
      {...rest}
      ref={ref}
      className={["kapi-linechart", endpointLabels && "kapi-linechart--endlabels", className]
        .filter(Boolean)
        .join(" ")}
      role="group"
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <KapiChartFrame
        title={title}
        titleId={titleId}
        series={shown}
        categories={categories}
        valueAt={valueAt}
        unit={unit}
        view={current}
        onViewChange={setView}
        text={text}
        block="kapi-linechart"
      >
        {/* Serie en el tiempo: el plot va siempre de izquierda a derecha, también en RTL (ver el CSS). */}
        <div className="kapi-linechart__plot" role="img" aria-label={summary} dir="ltr">
          <div className="kapi-linechart__axis">
            {ticks.map((tick) => (
              <div key={tick} className="kapi-linechart__tick" style={chartVars({ y: barHeight(tick, max) })}>
                <span className="kapi-linechart__ticklabel">{withChartUnit(barTickLabel(tick), unit)}</span>
              </div>
            ))}
          </div>

          <div className="kapi-linechart__canvas">
            <svg
              className="kapi-linechart__svg"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              {shown.map((s, slot) =>
                fill ? (
                  <path
                    key={`${s.id}-area`}
                    className="kapi-linechart__area"
                    d={areaPath(puntos[slot] as ReturnType<typeof linePoints>)}
                    style={chartVars({ slot })}
                  />
                ) : null
              )}
              {shown.map((s, slot) => (
                <path
                  key={s.id}
                  className="kapi-linechart__line"
                  d={linePath(puntos[slot] as ReturnType<typeof linePoints>)}
                  style={chartVars({ slot })}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {shown.map((s, slot) =>
              (puntos[slot] as ReturnType<typeof linePoints>).map((p, i) => (
                <KapiTooltip
                  key={`${s.id}-${i}`}
                  label={`${s.label} · ${categories[i] ?? ""}: ${withChartUnit(formatDataValue(p.value, formatLocale), unit)}`}
                  className="kapi-linechart__dotwrap"
                  // La posición va en el WRAPPER y no en el punto: la burbuja se ubica midiendo el
                  // rect de su disparador, así que un wrapper del tamaño del lienzo la manda al
                  // borde izquierdo. Las custom properties igual bajan al punto por herencia.
                  style={chartVars({ slot, x: p.x, y: p.y })}
                >
                  <span className="kapi-linechart__dot" />
                </KapiTooltip>
              ))
            )}

            {endpointLabels
              ? shown.map((s, slot) => {
                  const end = lineEndpoint(puntos[slot] as ReturnType<typeof linePoints>);
                  return end ? (
                    <span
                      key={`${s.id}-end`}
                      className="kapi-linechart__endlabel"
                      style={chartVars({ y: end.y })}
                    >
                      {s.label}
                    </span>
                  ) : null;
                })
              : null}
          </div>

          <div className="kapi-linechart__cats">
            {categories.map((category, i) => (
              <span key={`${category}-${i}`} className="kapi-linechart__cat">
                {category}
              </span>
            ))}
          </div>
        </div>
      </KapiChartFrame>
    </div>
  );
}
