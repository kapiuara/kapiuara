import { type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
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
  barAxisEnd,
  barHeight,
  barCategoryOrder,
  barDivergingExtent,
  barDivergingPosition,
  barDivergingScale,
  barDivergingSegments,
  barDivergingSize,
  barDivergingSplit,
  barDivergingVisible,
  barScale,
  barSeriesTotals,
  barStackSegments,
  barStackTotals,
  barTickLabel,
  barValueLabelPredicate,
  type KapiBarDiverging,
  type KapiBarSort,
  type KapiBarValueLabels
} from "./barChartLogic";
import { ordinalSeriesColor } from "./barOrdinalLogic";
import "./KapiBarChart.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { BAR_CHART_SLOTS } from "./barChartSlots";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { lengthValue } from "../layout/layoutPrimitives";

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

/** Lo que `formatValue` sabe del valor que está escribiendo. */
export type KapiBarChartValueContext = {
  /** Dónde se escribe: sobre la barra, en el tooltip o en la tabla. Sirve para acortar el de la barra. */
  place: "label" | "tooltip" | "table";
  /** Índice de la categoría, en el orden de `categories` (no en el que quedó al ordenar). */
  categoryIndex: number;
  /** La etiqueta de esa categoría. */
  category: string;
  /** Índice de la serie, en el orden de `series`. */
  seriesIndex: number;
  /** La serie del valor. */
  series: KapiBarChartSeries;
  /** El total de la CATEGORÍA: la suma de todas las series en ella. Es el 100 % de una barra apilada. */
  total: number;
  /** El total de la SERIE: la suma de sus categorías. Es el 100 % de una pregunta con una barra por opción. */
  seriesTotal: number;
};

/** De dónde salen los colores de las series: la paleta de datos, o una rampa para los pasos de una escala. */
export type KapiBarPalette = "categorical" | "ordinal";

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
   * Los colores de las series. `categorical` usa los ocho slots de la paleta de datos, que sólo se
   * distinguen entre sí. `ordinal` es para series que son los pasos de una escala («Muy en
   * desacuerdo» … «Muy de acuerdo»), en el orden de `series`: un solo matiz, el del acento, que se
   * aleja del fondo en cada paso, así el orden se lee sin mirar la leyenda. @default "categorical"
   */
  palette?: KapiBarPalette | undefined;
  /**
   * Título visible. Sin título hay que pasar `aria-label`: un gráfico sin nombre no se puede
   * anunciar ni encontrar.
   */
  title?: ReactNode;
  /** Pasos del eje vertical sobre el cero. @default 4 */
  tickCount?: number | undefined;
  /**
   * Dónde termina el eje de valores. Sin esto sale del mayor valor, redondeado hacia arriba; pasarlo
   * sirve para un porcentaje, que siempre termina en 100 aunque sus partes redondeadas sumen 100,1, y
   * para que dos gráficos compartan la escala. Lo que se pasa del final se corta en el borde, y el
   * texto sigue diciendo el valor; en una pila, un segmento que empieza después del final no se dibuja
   * y queda en la tabla. Con `diverging` es el final de cada lado. Un valor que no es mayor
   * que cero se ignora.
   */
  max?: number | undefined;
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
  /**
   * Cómo se escribe un valor, cuando el número solo no alcanza: una cantidad con su porcentaje,
   * `(n, { seriesTotal }) => `${n} · ${Math.round((n / seriesTotal) * 100)} %``. Se usa en la etiqueta
   * sobre la barra, en el tooltip y en la tabla, y reemplaza ahí al número con su `unit`; el eje
   * sigue escribiendo el número abreviado con `unit`. Recibe el valor sin formatear y su contexto:
   * ver `KapiBarChartValueContext`.
   */
  formatValue?: ((value: number, context: KapiBarChartValueContext) => ReactNode) | undefined;
  /**
   * Ancho de la columna de etiquetas de un gráfico acostado; un número son px. La etiqueta que no
   * entra en ese ancho sigue en otra línea y la fila crece con ella. Nunca ocupa más de la mitad
   * del gráfico. No hace nada en vertical. @default 136
   */
  labelWidth?: number | string | undefined;
  /**
   * Ajusta esa columna a la etiqueta más larga, con `labelWidth` como máximo: con «0» a «10» queda
   * angosta y el lugar es para las barras; una etiqueta larga sigue en otra línea. No hace nada en
   * vertical. @default false
   */
  fitLabels?: boolean | undefined;
  /** Nombre del eje de valores («Cantidad de respuestas»), escrito junto al eje. Sin esto no se dibuja nada. */
  axisLabel?: ReactNode;
  /**
   * Vista mostrada, si la controla el consumidor. `both` dibuja el gráfico con su tabla debajo y
   * sin selector de vista.
   */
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
  palette = "categorical",
  tickCount = 4,
  max: maxProp,
  horizontal: horizontalProp = false,
  sort = "none",
  stacked: stackedProp = false,
  diverging = false,
  values,
  unit,
  formatValue,
  labelWidth,
  fitLabels = false,
  axisLabel,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
  style,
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
  const end = barAxisEnd(maxProp);
  const { max, ticks } = barScale(escala, tickCount, end);
  const colorAt = palette === "ordinal" ? (n: number) => ordinalSeriesColor(n, shown.length) : undefined;
  // What `formatValue` needs to write a share: the total of each category and of each series.
  const categoryTotals = barStackTotals(filas, categories.length);
  const seriesTotals = barSeriesTotals(filas);
  // The text of one value. With `formatValue` the app writes it everywhere but on the axis; without
  // it each place keeps its own number format (short on the bar, exact in the tooltip and table).
  const valueText = (
    n: number,
    i: number,
    place: KapiBarChartValueContext["place"],
    fallback: (value: number) => string
  ): ReactNode => {
    const s = shown[n] as KapiBarChartSeries;
    const value = seriesValueAt(s, i);
    if (!formatValue) return withChartUnit(fallback(value), unit);
    return formatValue(value, {
      place,
      categoryIndex: i,
      category: categories[i] as string,
      seriesIndex: n,
      series: s,
      total: categoryTotals[i] as number,
      seriesTotal: seriesTotals[n] as number
    });
  };
  const exact = (value: number): string => formatDataValue(value, formatLocale);
  // Diverging: one split for the whole chart and one axis for every row, so rows compare.
  const split = isDiverging
    ? barDivergingSplit(
        shown.map((s) => s.id),
        diverging
      )
    : null;
  const divergingScale = split
    ? barDivergingScale(barDivergingExtent(filas, categories.length, split), tickCount, end)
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
      // With a fixed end a stack can be longer than the axis, and it is cut there.
      if (stacked && end !== undefined) {
        return barStackSegments(
          filas.map((fila) => fila[i] as number),
          max
        ).map(({ series: n, size }) => ({ n, vars: { slot: n, color: colorAt?.(n), y: size } }));
      }
      return shown.map((s, n) => ({
        n,
        vars: { slot: n, color: colorAt?.(n), y: barHeight(seriesValueAt(s, i), max) }
      }));
    }
    return barDivergingSegments(
      filas.map((fila) => fila[i] as number),
      split
    )
      .map((segment) => ({
        ...segment,
        length:
          end === undefined
            ? barDivergingSize(segment.size, divergingScale)
            : barDivergingVisible(segment, divergingScale)
      }))
      .filter(({ length }) => length > 0)
      .map((segment) => ({
        n: segment.series,
        vars: {
          slot: segment.series,
          color: colorAt?.(segment.series),
          x: barDivergingPosition(segment.start, divergingScale),
          y: segment.length
        }
      }));
  };

  // Acostado and not stacked, a value goes after its bar, and the plot ends before the chart does so
  // that the longest one always fits there. That width is the browser's: these are the same texts,
  // invisible, and the track they are in is as wide as the widest. Stacked, the value goes inside its
  // segment or is not written, so there is nothing to reserve.
  const roomTexts: ReactNode[] =
    horizontal && !stacked
      ? shown.flatMap((_, n) =>
          orden
            .filter((i) => labelled(n * categories.length + i))
            .map((i) => valueText(n, i, "label", barTickLabel))
            // What React does not draw takes no room (`condition && text`).
            .filter((text) => text != null && typeof text !== "boolean" && text !== "")
        )
      : [];
  const hasRoom = roomTexts.length > 0;

  const summary = chartSummary(
    stacked ? text.kindStackedBars : text.kindBars,
    text,
    shown.length,
    categories.length,
    current === "both"
  );
  const shownTicks = divergingScale ? divergingScale.ticks : ticks;
  const axisName =
    axisLabel === undefined || axisLabel === null || axisLabel === false ? null : (
      <div {...slot(BAR_CHART_SLOTS, "axislabel", classNames)}>{axisLabel}</div>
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
        hasRoom && "kapi-barchart--room",
        horizontal && fitLabels && "kapi-barchart--fit",
        className
      )}
      // El rol va DESPUÉS del spread a propósito: la convención del repo es que `{...rest}` no
      // pise rol, ARIA ni handlers propios. Que un gráfico sea un `group` es parte de su
      // contrato, no una preferencia del que lo usa.
      role="group"
      // Spread condicional y no `undefined` explícito: sin título, pasar la prop en `undefined`
      // después de `{...rest}` le borraría al consumidor su propio `aria-labelledby`.
      {...(title ? { "aria-labelledby": titleId } : {})}
      // Data, like the chart variables: the width of the label column is the app's number.
      {...(labelWidth === undefined && style === undefined
        ? {}
        : {
            style: {
              ...style,
              ...(labelWidth === undefined ? {} : { "--kapi-barchart-cat": lengthValue(labelWidth) })
            } as CSSProperties
          })}
    >
      <KapiChartFrame
        title={title}
        titleId={titleId}
        series={shown}
        categories={categories}
        valueAt={(n, i) => seriesValueAt(shown[n] as KapiBarChartSeries, i)}
        unit={unit}
        {...(formatValue ? { cellAt: (n: number, i: number) => valueText(n, i, "table", exact) } : {})}
        view={current}
        onViewChange={setView}
        text={text}
        slots={BAR_CHART_SLOTS}
        classNames={classNames}
        colorAt={colorAt}
      >
        {/* The name of a vertical value axis goes over it, at the start; acostado, under it. */}
        {horizontal ? null : axisName}
        <div {...slot(BAR_CHART_SLOTS, "plot", classNames)} role="img" aria-label={summary}>
          <div {...slot(BAR_CHART_SLOTS, "axis", classNames)}>
            {shownTicks.map((tick, t) => (
              <div
                key={tick}
                // Acostado the first and the last line are the edges of the plot: a label centered
                // on them would hang half outside, so the sheet aligns those two to the edge.
                {...slot(
                  BAR_CHART_SLOTS,
                  "tick",
                  classNames,
                  horizontal && t === 0 && "kapi-barchart__tick--start",
                  horizontal && t === shownTicks.length - 1 && "kapi-barchart__tick--end"
                )}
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
                      const direct = labelled(n * categories.length + i) ? (
                        <span {...slot(BAR_CHART_SLOTS, "value", classNames)}>
                          {valueText(n, i, "label", barTickLabel)}
                        </span>
                      ) : null;
                      const tip = valueText(n, i, "tooltip", exact);
                      return (
                        <KapiTooltip
                          key={s.id}
                          // A plain value keeps the label a string, which is what the tooltip can
                          // measure to pick its side.
                          label={
                            typeof tip === "string" ? (
                              `${s.label} · ${category}: ${tip}`
                            ) : (
                              <>
                                {s.label} · {category}: {tip}
                              </>
                            )
                          }
                          className="kapi-barchart__slot"
                          // El dato va en la COLUMNA y no en la barra, y las custom properties
                          // heredan: agrupado el CSS lo usa como alto de la barra dentro de una
                          // columna entera, y apilado como alto de la columna misma. Un solo
                          // número, dos lecturas, y el `.tsx` no sabe cuál está en juego.
                          style={chartVars(vars)}
                        >
                          <div {...slot(BAR_CHART_SLOTS, "bar", classNames)}>
                            {horizontal ? null : direct}
                          </div>
                          {/* Acostado the value hangs from the TRACK and not from the bar: the box
                              spans the whole row, so the sheet can keep the label inside the plot
                              when the bar reaches the end. */}
                          {horizontal && direct ? (
                            <span className="kapi-barchart__valuebox">{direct}</span>
                          ) : null}
                        </KapiTooltip>
                      );
                    })}
                  </div>
                  <div {...slot(BAR_CHART_SLOTS, "cat", classNames)}>{category}</div>
                </div>
              );
            })}
          </div>
          {hasRoom ? (
            <div className="kapi-barchart__room" aria-hidden="true">
              {[...new Set(roomTexts)].map((content, i) =>
                // A plain text goes in an attribute that the sheet writes: as a text node, whoever
                // looks a value up would find it twice.
                typeof content === "object" ? (
                  <span key={i}>{content}</span>
                ) : (
                  <span key={i} data-text={String(content)} />
                )
              )}
            </div>
          ) : null}
        </div>
        {horizontal ? axisName : null}
      </KapiChartFrame>
    </div>
  );
}
