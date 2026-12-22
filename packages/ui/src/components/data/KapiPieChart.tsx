import { type HTMLAttributes, type ReactNode, type Ref } from "react";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import {
  KapiChartFrame,
  useChartLabels,
  useChartTitleId,
  useChartView,
  chartVars,
  withChartUnit,
  type KapiChartLabels,
  type KapiChartTableRow,
  type KapiChartUnit,
  type KapiChartView
} from "./chartFrame";
import {
  PIE_DONUT_INNER,
  formatPieShare,
  groupPieSlices,
  pieAngles,
  pieArcPath,
  piePercentages,
  type KapiPieDatum
} from "./pieChartLogic";
import "./KapiPieChart.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { PIE_CHART_SLOTS } from "./pieChartSlots";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";

/** Una porción de la torta: su nombre y su valor. El porcentaje lo calcula el gráfico. */
export type KapiPieChartSlice = KapiPieDatum;

/** Torta entera o anillo con un agujero en el centro. */
export type KapiPieChartVariant = "pie" | "donut";

/**
 * Clases por parte de la torta: `classNames={{ slice: "mi-clase" }}`. Se SUMAN a las propias.
 * Incluye las partes que dibuja la cáscara compartida (`head`, `title`, `legend`…), una vez por gráfico.
 */
export type KapiPieChartClassNames = KapiClassNames<"pieChart">;

export type KapiPieChartProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
  /**
   * Las porciones, en orden: la N toma el color `--kapi-series-N`. La paleta tiene ocho slots y no
   * cicla, así que de la novena en adelante se suman en una sola porción «Otros», con el color
   * neutro; para que las chicas sean las que se agrupan, pásalas ordenadas de mayor a menor. Un
   * valor negativo o no finito se lee como cero, y una porción en cero no se dibuja pero queda en
   * la leyenda y en la tabla con 0 %.
   */
  slices: readonly KapiPieChartSlice[];
  /** `pie` es la torta entera; `donut`, el anillo, que deja el centro para el total. @default "pie" */
  variant?: KapiPieChartVariant | undefined;
  /**
   * Qué va en el centro del anillo. Sin la prop, el total de las porciones con su unidad y el
   * rótulo «Total»; `null` lo deja vacío. En la torta se ignora: no tiene centro.
   */
  center?: ReactNode | undefined;
  /**
   * Dibuja la leyenda con el nombre y el porcentaje de cada porción. Con `false` no se dibuja: para una
   * pantalla que ya lista las partes con sus importes. La vista de tabla sigue nombrando cada porción.
   * @default true
   */
  legend?: boolean | undefined;
  /**
   * Título visible. Sin título hay que pasar `aria-label`: un gráfico sin nombre no se puede
   * anunciar ni encontrar.
   */
  title?: ReactNode;
  /**
   * Decimales de los porcentajes de la leyenda y la tabla. Se redondean para que sumen
   * exactamente 100 (resto mayor; con restos iguales gana la primera porción). @default 1
   */
  decimals?: number | undefined;
  /**
   * La unidad del valor: `(n) => `$ ${n}`` para una moneda. Se aplica al valor de la tabla, al del
   * tooltip de cada porción y al total del centro, para que digan todos lo mismo. Ver `KapiChartUnit`.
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
  classNames?: KapiPieChartClassNames | undefined;
};

/**
 * Gráfico de torta o de anillo, para ver cómo se reparte un total entre pocas partes.
 *
 * Como el resto de los gráficos trae la vista de tabla incorporada, con el valor y el porcentaje
 * de cada porción, y el plot es `role="img"` con un resumen: las porciones son píxeles. La leyenda
 * escribe el porcentaje al lado de cada nombre, así se lee sin pasar a la tabla.
 *
 * El SVG conserva su proporción (un círculo estirado es una elipse, y una elipse miente sobre la
 * parte de cada porción) y las porciones arrancan arriba y avanzan en el sentido del reloj.
 */
export function KapiPieChart({
  slices,
  variant = "pie",
  center,
  legend = true,
  title,
  decimals = 1,
  unit,
  view,
  defaultView = "chart",
  onViewChange,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiPieChartProps) {
  const formatLocale = useKapiFormatLocale();
  const text = useChartLabels(labels);
  const titleId = useChartTitleId();
  const { current, setView } = useChartView(view, defaultView, onViewChange);

  const donut = variant === "donut";
  const shown = groupPieSlices(slices, text.other);
  const values = shown.map((s) => s.value);
  const total = values.reduce((a, b) => a + b, 0);
  const percents = piePercentages(values, decimals);
  const angles = pieAngles(values);
  const fmtValue = (v: number) => withChartUnit(formatDataValue(v, formatLocale), unit);
  const fmtShare = (p: number) => formatPieShare(p, formatLocale, decimals);

  // Una fila por porción: valor y porcentaje. El modelo categoría × serie del marco no aplica.
  const tableRows: KapiChartTableRow[] = shown.map((s, n) => ({
    id: s.id,
    slot: s.slot,
    header: s.label,
    cells: [fmtValue(s.value), fmtShare(percents[n] as number)]
  }));

  const summary = `${donut ? text.kindDonut : text.kindPie}. ${(current === "both"
    ? text.pieSummaryInline
    : text.pieSummary
  ).replace("{slices}", String(shown.length))}`;

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(PIE_CHART_SLOTS, "root", classNames, donut && "kapi-piechart--donut", className)}
      role="group"
      {...(title ? { "aria-labelledby": titleId } : {})}
    >
      <KapiChartFrame
        title={title}
        titleId={titleId}
        // Con el total en cero no hay nada que dibujar: la cáscara muestra el estado vacío.
        series={total > 0 ? shown : []}
        categories={[text.value, text.share]}
        valueAt={() => 0}
        tableRows={tableRows}
        legendDetail={(n) => fmtShare(percents[n] as number)}
        legend={legend}
        view={current}
        onViewChange={setView}
        // La primera columna de la tabla nombra porciones, no series.
        text={{ ...text, series: text.slice }}
        slots={PIE_CHART_SLOTS}
        classNames={classNames}
      >
        <div {...slot(PIE_CHART_SLOTS, "plot", classNames)} role="img" aria-label={summary}>
          <svg
            {...slot(PIE_CHART_SLOTS, "svg", classNames)}
            viewBox="0 0 100 100"
            aria-hidden="true"
            focusable="false"
          >
            {shown.map((s, n) => {
              const a = angles[n] as { start: number; end: number };
              const d = pieArcPath(a.start, a.end, donut ? PIE_DONUT_INNER : 0);
              return d ? (
                <path
                  key={s.id}
                  {...slot(PIE_CHART_SLOTS, "slice", classNames)}
                  d={d}
                  fillRule="evenodd"
                  style={chartVars({ slot: s.slot })}
                >
                  {/* El tooltip nativo, para quien ve el gráfico y usa el mouse. */}
                  <title>{`${s.label}: ${fmtValue(s.value)} (${fmtShare(percents[n] as number)})`}</title>
                </path>
              ) : null;
            })}
          </svg>
          {donut && center !== null ? (
            <div {...slot(PIE_CHART_SLOTS, "center", classNames)}>
              {center === undefined ? (
                <>
                  <span {...slot(PIE_CHART_SLOTS, "total", classNames)}>{fmtValue(total)}</span>
                  <span {...slot(PIE_CHART_SLOTS, "totallabel", classNames)}>{text.total}</span>
                </>
              ) : (
                center
              )}
            </div>
          ) : null}
        </div>
      </KapiChartFrame>
    </div>
  );
}
