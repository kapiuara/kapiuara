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
import {
  barHeight,
  barCategoryOrder,
  barDivergingExtent,
  barDivergingPosition,
  barDivergingScale,
  barDivergingSegments,
  barDivergingSize,
  barDivergingSplit,
  barScale,
  barStackTotals,
  barTickLabel,
  barValueLabelPredicate,
  type KapiBarDiverging,
  type KapiBarSort,
  type KapiBarValueLabels
} from "./barChartLogic";
import "./KapiBarChart.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { BAR_CHART_SLOTS } from "./barChartSlots";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";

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

/**
 * Clases por parte del gráfico de barras: `classNames={{ plot: "mi-clase" }}`. Se SUMAN a las propias.
 * Incluye las partes que dibuja la cáscara compartida (`head`, `title`, `legend`…), una vez por gráfico.
 */
export type KapiBarChartClassNames = KapiClassNames<"barChart">;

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
  tickCount?: number | undefined;
  /**
   * Dibuja las barras acostadas, de izquierda a derecha, con las categorías en el eje vertical.
   * Es la forma de comparar partes cuando los nombres son largos o hay muchas: en vertical las
   * etiquetas se amontonan o se rotan, y una etiqueta rotada no se lee. @default false
   */
  horizontal?: boolean | undefined;
  /**
   * Ordena las categorías por su total antes de dibujarlas. Ordenado de mayor a menor es lo que
   * hace legible una comparación: el ojo lee el ranking sin contar.
   *
   * El default es no tocar el orden, y es a propósito: cuando el eje significa algo —meses, pasos
   * de un proceso— reordenar destruye la información. @default "none"
   */
  sort?: KapiBarSort | undefined;
  /**
   * Apila las series dentro de cada categoría en vez de ponerlas una al lado de la otra. Es para
   * ver cómo se reparte un total; para comparar las series entre sí, agrupadas se comparan mejor,
   * porque todas arrancan de la misma base.
   *
   * Apilado el eje llega a la suma más alta, no al mayor valor suelto, y el valor deja de
   * escribirse por defecto: una etiqueta por segmento se pisa con la de arriba y no hay forma de
   * saber si entra sin medir. El número queda en el tooltip y en la tabla. @default false
   */
  stacked?: boolean | undefined;
  /**
   * Barras apiladas acostadas que divergen desde una línea central: unas series crecen del centro
   * hacia el inicio, las otras hacia el fin, y la neutra queda a caballo, mitad de cada lado. Es
   * la forma de leer los resultados de una escala Likert: todas las filas comparten el centro y la
   * escala, así que el acuerdo y el desacuerdo se comparan entre preguntas de un vistazo.
   *
   * Implica `stacked` y `horizontal`: divergir sólo tiene sentido en una barra segmentada y
   * acostada, así que pasarlos aparte no hace falta y pasarlos en `false` no lo apaga.
   *
   * El lado lo da la SERIE, no el signo del valor (un conteo de «Muy en desacuerdo» es un número
   * positivo), y sale del orden de `series`, que ya es el de la escala: con `true` la primera
   * mitad es negativa, la segunda positiva y, si son impares, la del medio es la neutra. Con
   * `{ neutral: ["ns"] }` esas series son las neutras estén donde estén («No sabe» al final) y el
   * resto se reparte en mitades; si el resto es impar, la que sobra va al lado positivo. Se eligió
   * esta forma y no un índice de corte o tres listas de ids porque el caso típico no necesita
   * decir nada, y lo único que el orden no puede expresar es una neutra fuera del medio.
   *
   * El eje escribe magnitudes, sin signo menos del lado del inicio, y `tickCount` son los pasos
   * del lado más largo. La leyenda, los colores, el tooltip y la tabla no cambian. @default false
   */
  diverging?: KapiBarDiverging | undefined;
  /**
   * Qué barras llevan su valor escrito encima. `auto` las escribe todas mientras sean pocas y
   * arriba de ahí sólo la más alta; `max` siempre sólo la más alta; `none` ninguna, y el número
   * queda en el eje, el tooltip y la tabla. `all` las escribe todas: úsalo con muy pocas barras,
   * porque una etiqueta al lado de cada marca deja de leerse. @default "auto"
   */
  values?: KapiBarValueLabels | undefined;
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
  classNames?: KapiBarChartClassNames | undefined;
};

const seriesValueAt = (series: KapiBarChartSeries, index: number): number => series.values[index] ?? 0;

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
  horizontal: horizontalProp = false,
  sort = "none",
  stacked: stackedProp = false,
  diverging = false,
  values,
  unit,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiBarChartProps) {
  const formatLocale = useKapiFormatLocale();
  const text = useChartLabels(labels);
  const titleId = useChartTitleId();
  const { current, setView } = useChartView(view, defaultView, onViewChange);

  // Diverging is a stacked horizontal bar anchored at a center line: it implies both.
  const isDiverging = diverging !== false;
  const horizontal = horizontalProp || isDiverging;
  const stacked = stackedProp || isDiverging;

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
  const filas = shown.map((s) => categories.map((_, i) => seriesValueAt(s, i)));
  const orden = barCategoryOrder(filas, categories.length, sort);
  const all = shown.flatMap((s) => categories.map((_, i) => seriesValueAt(s, i)));
  // Apilado el eje llega a la suma por categoría: con el mayor valor suelto, la pila más alta se
  // saldría del plot.
  const escala = stacked ? barStackTotals(filas, categories.length) : all;
  const { max, ticks } = barScale(escala, tickCount);
  // Diverging: one split for the whole chart and one axis for every row, so rows compare.
  const split = isDiverging
    ? barDivergingSplit(
        shown.map((s) => s.id),
        diverging
      )
    : null;
  const divergingScale = split
    ? barDivergingScale(barDivergingExtent(filas, categories.length, split), tickCount)
    : null;
  // `all` va serie por serie, así que el índice plano de una barra es slot * categorías + i.
  // Apilado el default es no escribir ninguna: una etiqueta por segmento se pisa con la de arriba.
  const labelled = barValueLabelPredicate(all, values ?? (stacked ? "none" : "auto"));

  // The marks of one category, in DOM order, each with the series it draws and its geometry.
  // Diverging rows go in drawing order (negatives, neutral, positives) with an explicit start, and
  // drop their empty segments: an absolutely placed segment of zero width would still paint its
  // separator over its neighbour, and the rounded ends belong to the first and last one DRAWN.
  const marks = (i: number): { n: number; vars: Parameters<typeof chartVars>[0] }[] => {
    if (!split || !divergingScale) {
      return shown.map((s, n) => ({ n, vars: { slot: n, y: barHeight(seriesValueAt(s, i), max) } }));
    }
    return barDivergingSegments(
      filas.map((fila) => fila[i] as number),
      split
    )
      .filter((segment) => segment.size > 0)
      .map((segment) => ({
        n: segment.series,
        vars: {
          slot: segment.series,
          x: barDivergingPosition(segment.start, divergingScale),
          y: barDivergingSize(segment.size, divergingScale)
        }
      }));
  };

  const summary = chartSummary(
    stacked ? text.kindStackedBars : text.kindBars,
    text,
    shown.length,
    categories.length
  );

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(
        BAR_CHART_SLOTS,
        "root",
        classNames,
        horizontal && "kapi-barchart--horizontal",
        isDiverging && "kapi-barchart--diverging",
        className
      )}
      // El rol va DESPUÉS del spread a propósito: la convención del repo es que `{...rest}` no
      // pise rol, ARIA ni handlers propios. Que un gráfico sea un `group` es parte de su
      // contrato, no una preferencia del que lo usa.
      role="group"
      // Spread condicional y no `undefined` explícito: sin título, pasar la prop en `undefined`
      // después de `{...rest}` le borraría al consumidor su propio `aria-labelledby`.
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <KapiChartFrame
        title={title}
        titleId={titleId}
        series={shown}
        categories={categories}
        valueAt={(n, i) => seriesValueAt(shown[n] as KapiBarChartSeries, i)}
        unit={unit}
        view={current}
        onViewChange={setView}
        text={text}
        slots={BAR_CHART_SLOTS}
        classNames={classNames}
      >
        <div {...slot(BAR_CHART_SLOTS, "plot", classNames)} role="img" aria-label={summary}>
          <div {...slot(BAR_CHART_SLOTS, "axis", classNames)}>
            {(divergingScale ? divergingScale.ticks : ticks).map((tick) => (
              <div
                key={tick}
                {...slot(BAR_CHART_SLOTS, "tick", classNames)}
                style={chartVars({
                  y: divergingScale ? barDivergingPosition(tick, divergingScale) : barHeight(tick, max)
                })}
              >
                <span {...slot(BAR_CHART_SLOTS, "ticklabel", classNames)}>
                  {/* Diverging ticks carry the side in their sign; the label is the magnitude. */}
                  {withChartUnit(barTickLabel(Math.abs(tick)), unit)}
                </span>
              </div>
            ))}
            {divergingScale ? (
              <div
                {...slot(BAR_CHART_SLOTS, "center", classNames)}
                style={chartVars({ y: divergingScale.center })}
              />
            ) : null}
          </div>
          <div {...slot(BAR_CHART_SLOTS, "groups", classNames)}>
            {orden.map((i) => {
              const category = categories[i] as string;
              return (
                <div key={`${category}-${i}`} {...slot(BAR_CHART_SLOTS, "group", classNames)}>
                  <div
                    {...slot(BAR_CHART_SLOTS, "bars", classNames, stacked && "kapi-barchart__bars--stacked")}
                  >
                    {marks(i).map(({ n, vars }) => {
                      const s = shown[n] as KapiBarChartSeries;
                      const value = seriesValueAt(s, i);
                      return (
                        <KapiTooltip
                          key={s.id}
                          label={`${s.label} · ${category}: ${withChartUnit(formatDataValue(value, formatLocale), unit)}`}
                          className="kapi-barchart__slot"
                          // El dato va en la COLUMNA y no en la barra, y las custom properties
                          // heredan: agrupado el CSS lo usa como alto de la barra dentro de una
                          // columna entera, y apilado como alto de la columna misma. Un solo
                          // número, dos lecturas, y el `.tsx` no sabe cuál está en juego.
                          style={chartVars(vars)}
                        >
                          <div {...slot(BAR_CHART_SLOTS, "bar", classNames)}>
                            {labelled(n * categories.length + i) ? (
                              <span {...slot(BAR_CHART_SLOTS, "value", classNames)}>
                                {withChartUnit(barTickLabel(value), unit)}
                              </span>
                            ) : null}
                          </div>
                        </KapiTooltip>
                      );
                    })}
                  </div>
                  <div {...slot(BAR_CHART_SLOTS, "cat", classNames)}>{category}</div>
                </div>
              );
            })}
          </div>
        </div>
      </KapiChartFrame>
    </div>
  );
}
