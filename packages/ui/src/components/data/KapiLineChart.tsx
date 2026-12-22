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
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { LINE_CHART_SLOTS } from "./lineChartSlots";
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

/**
 * Clases por parte del gráfico de líneas: `classNames={{ plot: "mi-clase" }}`. Se SUMAN a las propias.
 * Incluye las partes que dibuja la cáscara compartida (`head`, `title`, `legend`…), una vez por gráfico.
 */
export type KapiLineChartClassNames = KapiClassNames<"lineChart">;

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
  /** Clases por parte, para tematizar sin tocar el CSS; se suman a las internas. */
  classNames?: KapiLineChartClassNames | undefined;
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
  classNames,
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

  const valueAt = (n: number, i: number): number => shown[n]?.values[i] ?? 0;
  const all = shown.flatMap((s) => categories.map((_, i) => s.values[i] ?? 0));
  const { max, ticks } = barScale(all, tickCount);
  const puntos = shown.map((s) => linePoints(s.values, max, categories.length));
  // El área es para UNA serie: dos rellenos encima se tapan y dejan de compararse.
  const fill = area && shown.length === 1;
  const endpointLabels = shown.length > 1 && shown.length <= ENDPOINT_LABEL_MAX_SERIES;

  const summary = chartSummary(text.kindLine, text, shown.length, categories.length, current === "both");

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(
        LINE_CHART_SLOTS,
        "root",
        classNames,
        endpointLabels && "kapi-linechart--endlabels",
        className
      )}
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
        slots={LINE_CHART_SLOTS}
        classNames={classNames}
      >
        {/* Serie en el tiempo: el plot va siempre de izquierda a derecha, también en RTL (ver el CSS). */}
        <div {...slot(LINE_CHART_SLOTS, "plot", classNames)} role="img" aria-label={summary} dir="ltr">
          <div {...slot(LINE_CHART_SLOTS, "axis", classNames)}>
            {ticks.map((tick) => (
              <div
                key={tick}
                {...slot(LINE_CHART_SLOTS, "tick", classNames)}
                style={chartVars({ y: barHeight(tick, max) })}
              >
                <span {...slot(LINE_CHART_SLOTS, "ticklabel", classNames)}>
                  {withChartUnit(barTickLabel(tick), unit)}
                </span>
              </div>
            ))}
          </div>

          <div {...slot(LINE_CHART_SLOTS, "canvas", classNames)}>
            <svg
              {...slot(LINE_CHART_SLOTS, "svg", classNames)}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              {shown.map((s, n) =>
                fill ? (
                  <path
                    key={`${s.id}-area`}
                    {...slot(LINE_CHART_SLOTS, "area", classNames)}
                    d={areaPath(puntos[n] as ReturnType<typeof linePoints>)}
                    style={chartVars({ slot: n })}
                  />
                ) : null
              )}
              {shown.map((s, n) => (
                <path
                  key={s.id}
                  {...slot(LINE_CHART_SLOTS, "line", classNames)}
                  d={linePath(puntos[n] as ReturnType<typeof linePoints>)}
                  style={chartVars({ slot: n })}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {shown.map((s, n) =>
              (puntos[n] as ReturnType<typeof linePoints>).map((p, i) => (
                <KapiTooltip
                  key={`${s.id}-${i}`}
                  label={`${s.label} · ${categories[i] ?? ""}: ${withChartUnit(formatDataValue(p.value, formatLocale), unit)}`}
                  className="kapi-linechart__dotwrap"
                  // La posición va en el WRAPPER y no en el punto: la burbuja se ubica midiendo el
                  // rect de su disparador, así que un wrapper del tamaño del lienzo la manda al
                  // borde izquierdo. Las custom properties igual bajan al punto por herencia.
                  style={chartVars({ slot: n, x: p.x, y: p.y })}
                >
                  <span {...slot(LINE_CHART_SLOTS, "dot", classNames)} />
                </KapiTooltip>
              ))
            )}

            {endpointLabels
              ? shown.map((s, n) => {
                  const end = lineEndpoint(puntos[n] as ReturnType<typeof linePoints>);
                  return end ? (
                    <span
                      key={`${s.id}-end`}
                      {...slot(LINE_CHART_SLOTS, "endlabel", classNames)}
                      style={chartVars({ y: end.y })}
                    >
                      {s.label}
                    </span>
                  ) : null;
                })
              : null}
          </div>

          <div {...slot(LINE_CHART_SLOTS, "cats", classNames)}>
            {categories.map((category, i) => (
              <span key={`${category}-${i}`} {...slot(LINE_CHART_SLOTS, "cat", classNames)}>
                {category}
              </span>
            ))}
          </div>
        </div>
      </KapiChartFrame>
    </div>
  );
}
