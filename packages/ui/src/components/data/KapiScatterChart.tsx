import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  chartSummary,
  chartVars,
  KapiChartFrame,
  useChartLabels,
  useChartTitleId,
  useChartView,
  withChartUnit,
  type KapiChartTableRow,
  type KapiChartUnit,
  type KapiChartView
} from "./chartFrame";
import { SERIES_SLOTS } from "../../hooks/themeDeriveLogic";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiChartLabels } from "./chartFrame";
import { KapiTooltip } from "../overlays/KapiTooltip";
import {
  scatterAxis,
  scatterInside,
  scatterPosition,
  scatterTickLabel,
  type KapiScatterPoint
} from "./scatterLogic";
import "./KapiScatterChart.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { SCATTER_CHART_SLOTS } from "./scatterChartSlots";

export type { KapiScatterPoint };

/** Una serie de puntos: su nombre para la leyenda y sus pares (x, y). */
export type KapiScatterSeries = {
  /** Id estable; clave de React y de la fila de la tabla. */
  id: string;
  /** Nombre en la leyenda y en la tabla. */
  label: string;
  /** Los puntos de la serie. */
  points: readonly KapiScatterPoint[];
};

/**
 * Clases por parte del gráfico de dispersión: `classNames={{ plot: "mi-clase" }}`. Se SUMAN a las propias.
 * Incluye las partes que dibuja la cáscara compartida (`head`, `title`, `legend`…), una vez por gráfico.
 */
export type KapiScatterChartClassNames = KapiClassNames<"scatterChart">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la raíz. */
export type KapiScatterChartProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte, para tematizar sin tocar el CSS; se suman a las internas. */
  classNames?: KapiScatterChartClassNames | undefined;
  /** Series de puntos. Más de los slots de la paleta se recortan, como en el resto de los gráficos. */
  series: readonly KapiScatterSeries[];
  /** Título visible; sin él hace falta `aria-label` en la raíz. */
  title?: ReactNode;
  /** Nombre del eje horizontal (encabezado de columna en la tabla). @default "X" */
  xLabel?: string | undefined;
  /** Nombre del eje vertical (encabezado de columna en la tabla). @default "Y" */
  yLabel?: string | undefined;
  /** Marcas como mucho en cada eje. @default 4 */
  tickCount?: number | undefined;
  /** Unidad del eje horizontal, aplicada a sus marcas y a su columna de la tabla. */
  xUnit?: KapiChartUnit | undefined;
  /** Unidad del eje vertical. */
  yUnit?: KapiChartUnit | undefined;
  /** Vista mostrada (gráfico o tabla). */
  view?: KapiChartView | undefined;
  /** Vista inicial. @default "chart" */
  defaultView?: KapiChartView | undefined;
  /** Avisa el cambio de vista. */
  onViewChange?: ((view: KapiChartView) => void) | undefined;
  /** Textos fijos del marco (leyenda, tabla, vacío). */
  labels?: KapiLabelsOverride<KapiChartLabels> | undefined;
};

/**
 * Gráfico de dispersión: una nube de puntos con **dos ejes numéricos**.
 *
 * Es una forma nueva y no una prop de otra, y el motivo es el dato: todas las demás formas del
 * sistema llevan un eje categórico (`categories: readonly string[]`) y una serie de valores contra
 * él. Acá cada punto tiene dos números y no hay categorías, así que ni el eje ni la tabla del resto
 * sirven tal cual (por eso el marco acepta `tableRows`).
 *
 * Los puntos son HTML posicionado en porcentajes, no círculos de un SVG estirado: dentro de un
 * `viewBox` con `preserveAspectRatio="none"` un círculo sale ovalado.
 *
 * Igual que las barras y las líneas: la vista de tabla no es opcional y el plot es `role="img"`.
 */
export function KapiScatterChart({
  series,
  title,
  xLabel = "X",
  yLabel = "Y",
  tickCount = 4,
  xUnit,
  yUnit,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiScatterChartProps) {
  const formatLocale = useKapiFormatLocale();
  const text = useChartLabels(labels);
  const titleId = useChartTitleId();
  const { current, setView } = useChartView(view, defaultView, onViewChange);

  const shown = series.slice(0, SERIES_SLOTS);
  if (series.length > SERIES_SLOTS && process.env.NODE_ENV !== "production") {
    console.warn(
      `KapiScatterChart: ${series.length} series y la paleta tiene ${SERIES_SLOTS} slots. ` +
        `Se dibujan las primeras ${SERIES_SLOTS}; agrupá el resto en vez de perderlo.`
    );
  }

  const todos = shown.flatMap((s) => s.points);
  const ejeX = scatterAxis(
    todos.map((p) => p.x),
    tickCount
  );
  const ejeY = scatterAxis(
    todos.map((p) => p.y),
    tickCount
  );

  const fmt = (v: number, unit: KapiChartUnit | undefined) =>
    withChartUnit(formatDataValue(v, formatLocale), unit);

  // Una fila por PUNTO, con sus dos coordenadas: el modelo categoría × serie del marco tiraría una.
  const tableRows: KapiChartTableRow[] = shown.flatMap((s, n) =>
    s.points.map((p, i) => ({
      id: `${s.id}-${i}`,
      slot: n,
      header: p.label ?? `${s.label} ${i + 1}`,
      cells: [fmt(p.x, xUnit), fmt(p.y, yUnit)]
    }))
  );

  const summary = chartSummary(text.kindScatter, text, shown.length, todos.length, current === "both");

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(SCATTER_CHART_SLOTS, "root", classNames, className)}
      role="group"
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <KapiChartFrame
        title={title}
        titleId={titleId}
        series={shown}
        categories={[xLabel, yLabel]}
        valueAt={() => 0}
        tableRows={tableRows}
        view={current}
        onViewChange={setView}
        text={text}
        slots={SCATTER_CHART_SLOTS}
        classNames={classNames}
      >
        {/* Como la línea: el plot va siempre de izquierda a derecha, también en RTL (ver el CSS). */}
        <div {...slot(SCATTER_CHART_SLOTS, "plot", classNames)} role="img" aria-label={summary} dir="ltr">
          <div {...slot(SCATTER_CHART_SLOTS, "axisy", classNames)}>
            {ejeY.ticks.map((tick) => (
              <div
                key={tick}
                {...slot(SCATTER_CHART_SLOTS, "ticky", classNames)}
                style={chartVars({ y: ((tick - ejeY.min) / (ejeY.max - ejeY.min || 1)) * 100 })}
              >
                <span {...slot(SCATTER_CHART_SLOTS, "ticklabel", classNames)}>
                  {withChartUnit(scatterTickLabel(tick), yUnit)}
                </span>
              </div>
            ))}
          </div>

          <div {...slot(SCATTER_CHART_SLOTS, "canvas", classNames)}>
            {shown.map((s, n) =>
              s.points
                .map((p, i) => ({ p, i }))
                // Un punto fuera de la ventana se descarta en vez de dibujarse pisado contra el
                // borde, donde mentiría sobre su valor.
                .filter(({ p }) => scatterInside(p, ejeX, ejeY))
                .map(({ p, i }) => {
                  const { cx, cy } = scatterPosition(p, ejeX, ejeY);
                  return (
                    <KapiTooltip
                      key={`${s.id}-${i}`}
                      label={`${p.label ?? s.label} · ${xLabel} ${fmt(p.x, xUnit)} · ${yLabel} ${fmt(p.y, yUnit)}`}
                      className="kapi-scatterchart__dotwrap"
                      // La posición va en el WRAPPER y no en el punto, por lo mismo que en la línea:
                      // la burbuja se ubica midiendo el rect de su disparador.
                      style={chartVars({ slot: n, x: cx, y: 100 - cy })}
                    >
                      <span {...slot(SCATTER_CHART_SLOTS, "dot", classNames)} />
                    </KapiTooltip>
                  );
                })
            )}
          </div>

          <div {...slot(SCATTER_CHART_SLOTS, "axisx", classNames)}>
            {ejeX.ticks.map((tick) => (
              <div
                key={tick}
                {...slot(SCATTER_CHART_SLOTS, "tickx", classNames)}
                style={chartVars({ x: ((tick - ejeX.min) / (ejeX.max - ejeX.min || 1)) * 100 })}
              >
                <span {...slot(SCATTER_CHART_SLOTS, "ticklabel", classNames)}>
                  {withChartUnit(scatterTickLabel(tick), xUnit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </KapiChartFrame>
    </div>
  );
}
