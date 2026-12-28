// La cáscara que comparten todos los gráficos: título, selector de vista, leyenda, vista de
import { useControllableState } from "../../hooks/useControllableState";
// tabla y estado vacío. No se exporta desde el barril: es composición interna, no API.
//
// Existe porque la tabla NO es opcional. Tres slots de la paleta clara quedan abajo de 3:1 contra
// la card, así que el color solo no alcanza para leer un gráfico: cada forma nueva tiene que
// traer su tabla, y si cada una la escribiera por su cuenta, la primera que se olvide deja un
// gráfico ilegible sin que nada lo note.
import { ChartTableWrap } from "./ChartTableWrap";
import { useId, type CSSProperties, type ReactNode } from "react";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { KapiSegmented, type KapiSegmentedItem } from "../inputs/KapiSegmented";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot, type SlotParts, type SlotTable } from "../slotsLogic";
import { seriesColor } from "./pieChartLogic";

/** Textos que comparten los gráficos. */
export type KapiChartLabels = {
  /** Opción que muestra el gráfico. */
  chartView: string;
  /** Opción que muestra la tabla con los mismos datos. */
  tableView: string;
  /** Nombre del selector de vista. */
  view: string;
  /** Encabezado de la primera columna de la tabla. */
  series: string;
  /** Qué se dice cuando no hay nada que dibujar. */
  empty: string;
  /** Cómo se describe el gráfico para quien no lo ve; `{series}` y `{categories}` se reemplazan. */
  summary: string;
  /** El mismo resumen cuando la tabla va debajo del gráfico (`view="both"`) y no hay vista que cambiar. */
  summaryInline: string;
  /** Cómo se nombra cada forma al empezar ese resumen. */
  kindBars: string;
  kindStackedBars: string;
  kindLine: string;
  kindScatter: string;
  kindPie: string;
  kindDonut: string;
  /** Resumen de una torta o un anillo; `{slices}` se reemplaza por la cantidad de porciones. */
  pieSummary: string;
  /** El mismo resumen cuando la tabla va debajo de la torta (`view="both"`) y no hay vista que cambiar. */
  pieSummaryInline: string;
  /** Encabezado de la primera columna de la tabla de una torta. */
  slice: string;
  /** Encabezado de la columna del valor en la tabla de una torta. */
  value: string;
  /** Encabezado de la columna del porcentaje en la tabla de una torta. */
  share: string;
  /** Nombre de la porción que junta todo lo que no entra en los ocho colores de la paleta. */
  other: string;
  /** Rótulo del total en el centro de un anillo. */
  total: string;
};

export const DEFAULT_CHART_LABELS: KapiChartLabels = {
  chartView: "Gráfico",
  tableView: "Tabla",
  view: "Vista de los datos",
  series: "Serie",
  empty: "Sin datos para mostrar",
  summary: "{series} series en {categories} categorías. Cambia a la vista de tabla para leer los valores.",
  summaryInline: "{series} series en {categories} categorías. Los valores están en la tabla que sigue.",
  kindBars: "Gráfico de barras",
  kindStackedBars: "Gráfico de barras apiladas",
  kindLine: "Gráfico de líneas",
  kindScatter: "Gráfico de dispersión",
  kindPie: "Gráfico de torta",
  kindDonut: "Gráfico de anillo",
  pieSummary: "{slices} porciones. Cambia a la vista de tabla para leer los valores y los porcentajes.",
  pieSummaryInline: "{slices} porciones. Los valores y los porcentajes están en la tabla que sigue.",
  slice: "Porción",
  value: "Valor",
  share: "Porcentaje",
  other: "Otros",
  total: "Total"
};

/**
 * El nombre accesible del plot: la forma, y después el resumen con sus números. Vive acá y no en
 * cada gráfico porque armarlo concatenando un literal suelto deja la mitad de la frase fuera del
 * sistema de locales, y quien traduzca con `KapiLocaleProvider` se queda con una frase a medias.
 */
export const chartSummary = (
  kind: string,
  text: KapiChartLabels,
  series: number,
  categories: number,
  /** La tabla está a la vista junto al gráfico: el resumen la señala en vez de mandar a cambiar de vista. */
  inline = false
): string =>
  `${kind}. ${(inline ? text.summaryInline : text.summary).replace("{series}", String(series)).replace("{categories}", String(categories))}`;

/**
 * Cómo se nombra la unidad de un valor: `(n) => `$ ${n}`` o `(n) => `${n} %``.
 *
 * RECIBE TEXTO, NO EL NÚMERO, y ésa es la decisión. El gráfico formatea distinto según dónde
 * escribe: el eje abrevia (`740,1 k`) porque una etiqueta compite por lugar, y la tabla no
 * (`740.100,5`) porque es donde el número se lee exacto. La unidad, en cambio, es la misma en los
 * dos. Si esta función recibiera el número, el consumidor tendría que decidir el formato y
 * replicar esa diferencia —o perderla—, y un eje con el importe completo deja de leerse.
 *
 * Así cada uno hace lo suyo: el gráfico sabe de números, el consumidor sabe de qué son.
 */
export type KapiChartUnit = (formatted: string) => string;

/** El valor con su unidad, si el consumidor dio una; sin ella el texto queda igual. */
export const withChartUnit = (formatted: string, unit?: KapiChartUnit): string =>
  unit ? unit(formatted) : formatted;

/**
 * Qué se está mostrando: el gráfico, la tabla, o `both`, el gráfico con su tabla debajo. Con `both`
 * no hay selector de vista: ya está todo a la vista y no queda nada que cambiar.
 */
export type KapiChartView = "chart" | "table" | "both";

/** Las dos vistas entre las que cambia el selector. */
type KapiChartToggleView = Exclude<KapiChartView, "both">;

/**
 * Las partes que dibuja la cáscara. Cada gráfico las declara en su propia tabla de slots (su clase
 * lleva el prefijo del bloque), así que la cáscara no recibe un prefijo sino la tabla entera: dibuja
 * con `slot()` y respeta el `classNames` del consumidor.
 */
export type KapiChartFramePart =
  "head" | "title" | "empty" | "tablewrap" | "table" | "serie" | "swatch" | "legend" | "legenditem";

/** La tabla de slots de un gráfico, con las partes que exige la cáscara. */
export type KapiChartFrameSlots = SlotTable<string, SlotParts & Record<KapiChartFramePart, string | null>>;

/** `classNames` del gráfico, en lo que toca a la cáscara. */
export type KapiChartFrameClassNames = { readonly [P in KapiChartFramePart]?: string | undefined };

/** Lo mínimo que la cáscara necesita saber de una serie para la leyenda y la tabla. */
export type KapiChartSeriesInfo = {
  /** Id estable; clave de React y de la fila. */
  id: string;
  /** Nombre en la leyenda y en la tabla. */
  label: string;
};

/** Una fila de la tabla cuando el dato no es categoría × serie (ver `tableRows`). */
export type KapiChartTableRow = {
  /** Clave de React. */
  id: string;
  /** Índice de la serie, para pintar su muestra de color. */
  slot: number;
  /** Nombre de la fila (la primera celda, en `<th scope="row">`). */
  header: string;
  /** Celdas ya formateadas, en el orden de `categories`. */
  cells: readonly string[];
};

export type KapiChartFrameProps = {
  /** Título visible; sin él hace falta `aria-label` en la raíz. */
  title?: ReactNode | undefined;
  /** Id del título, para que la raíz lo referencie. */
  titleId: string;
  /** Series ya recortadas a los slots de la paleta, en orden. */
  series: readonly KapiChartSeriesInfo[];
  /** Etiquetas del eje de categorías. */
  categories: readonly string[];
  /** El valor de una celda, por índice de serie y de categoría. */
  valueAt: (seriesIndex: number, categoryIndex: number) => number;
  /**
   * Filas propias de la tabla, para un gráfico cuyo dato **no** es categoría × serie. La dispersión
   * es ese caso: cada punto tiene DOS valores (x, y) y no hay una celda por categoría, así que sin
   * esto su tabla tendría que tirar una de las dos coordenadas. Con `tableRows`, `categories` pasa a
   * ser el encabezado de las columnas y cada fila trae su propio nombre y sus celdas ya formateadas.
   */
  tableRows?: readonly KapiChartTableRow[] | undefined;
  /** La unidad del valor, aplicada a las celdas de la tabla. Ver `KapiChartUnit`. */
  unit?: KapiChartUnit | undefined;
  /**
   * El contenido de una celda de la tabla, por índice de serie y de categoría, cuando el gráfico
   * escribe sus valores con un formato propio. Reemplaza al número con su `unit`.
   */
  cellAt?: ((seriesIndex: number, categoryIndex: number) => ReactNode) | undefined;
  /** Vista mostrada. */
  view: KapiChartView;
  /** Cambiar de vista. */
  onViewChange: (view: KapiChartView) => void;
  /** Textos ya resueltos. */
  text: KapiChartLabels;
  /** Tabla de slots del gráfico concreto: de ahí salen las clases y los `data-slot` de la cáscara. */
  slots: KapiChartFrameSlots;
  /** `classNames` del consumidor para las partes de la cáscara. */
  classNames?: KapiChartFrameClassNames | undefined;
  /**
   * Un dato que acompaña al nombre de cada serie en la leyenda, por índice: la torta escribe ahí
   * el porcentaje de cada porción, para que se lea sin pasar a la tabla.
   */
  legendDetail?: ((seriesIndex: number) => ReactNode) | undefined;
  /** Dibuja la leyenda (con más de una serie). @default true */
  legend?: boolean | undefined;
  /** Color de cada serie, por índice, cuando no es el slot N de la paleta de datos. */
  colorAt?: ((seriesIndex: number) => string) | undefined;
  /** El plot. Sólo se dibuja en la vista de gráfico. */
  children: ReactNode;
};

/** Resuelve los textos del gráfico: defaults < provider < prop. */
export const useChartLabels = (labels: KapiLabelsOverride<KapiChartLabels> | undefined) =>
  useLabels("chart", DEFAULT_CHART_LABELS, labels);

/** El estado de vista, controlado o propio, con la misma convención que el resto del sistema. */
export const useChartView = (
  view: KapiChartView | undefined,
  defaultView: KapiChartView,
  onViewChange: ((view: KapiChartView) => void) | undefined
) => {
  const [current, setView] = useControllableState<KapiChartView>(view, defaultView, onViewChange);
  return { current, setView };
};

/**
 * El dato, como custom properties. El componente dice CUÁNTO y de qué serie; el CSS decide qué
 * hacer con el número: si `y` es un alto, un `bottom` o un `translateY` es decisión de la hoja de
 * estilos, y cambiarla no toca el `.tsx`. Es el patrón de `--kapi-slider-pct`.
 *
 * Va inline y está bien que vaya: esto es **dato**, no diseño. El problema conocido del inline es
 * que le gana a una media query, y por eso las props de layout de las primitivas no pueden ir así;
 * pero una posición que sale del dato no cambia con el ancho — 37,5% del eje es 37,5% siempre.
 */
export const chartVars = ({
  slot,
  color,
  x,
  y
}: {
  /** Índice de la serie, 0-based: elige el slot de la paleta; del 8 en adelante, el de «Otros». */
  slot?: number | undefined;
  /** Color hecho de tokens, en vez del slot de la paleta (la rampa ordinal de las barras). */
  color?: string | undefined;
  /** Posición horizontal, en porcentaje del lienzo. */
  x?: number | undefined;
  /** Magnitud o posición vertical, en porcentaje del eje. */
  y?: number | undefined;
}): CSSProperties =>
  ({
    // Fuera de los ocho slots es el neutro de «Otros» (ver `seriesColor`), nunca un color inventado.
    ...(slot === undefined ? {} : { "--kapi-chart-slot": color ?? seriesColor(slot) }),
    ...(x === undefined ? {} : { "--kapi-chart-x": `${x}%` }),
    ...(y === undefined ? {} : { "--kapi-chart-y": `${y}%` })
  }) as CSSProperties;

/** El cuadrito de color de una serie. El texto va con tinta, nunca con el color del dato. */
export const ChartSwatch = ({
  slots,
  classNames,
  index,
  colorAt
}: {
  slots: KapiChartFrameSlots;
  classNames?: KapiChartFrameClassNames | undefined;
  /** Índice de la serie, 0-based. */
  index: number;
  colorAt?: KapiChartFrameProps["colorAt"];
}) => (
  <span {...slot(slots, "swatch", classNames)} style={chartVars({ slot: index, color: colorAt?.(index) })} />
);

export const KapiChartFrame = ({
  title,
  titleId,
  series,
  categories,
  valueAt,
  tableRows,
  unit,
  cellAt,
  view,
  onViewChange,
  text,
  slots,
  classNames,
  legendDetail,
  legend = true,
  colorAt,
  children
}: KapiChartFrameProps) => {
  const formatLocale = useKapiFormatLocale();
  const empty = series.length === 0 || categories.length === 0;
  // With `both` there is nothing to switch, so the switch goes; the head stays only for the title.
  const toggle = view !== "both";

  const table = () => (
    <ChartTableWrap {...slot(slots, "tablewrap", classNames)} label={text.tableView}>
      <table {...slot(slots, "table", classNames)}>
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
          {tableRows
            ? tableRows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <span {...slot(slots, "serie", classNames)}>
                      <ChartSwatch slots={slots} classNames={classNames} index={row.slot} colorAt={colorAt} />
                      {row.header}
                    </span>
                  </th>
                  {row.cells.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))
            : series.map((s, n) => (
                <tr key={s.id}>
                  <th scope="row">
                    <span {...slot(slots, "serie", classNames)}>
                      <ChartSwatch slots={slots} classNames={classNames} index={n} colorAt={colorAt} />
                      {s.label}
                    </span>
                  </th>
                  {categories.map((category, i) => (
                    <td key={`${category}-${i}`}>
                      {cellAt
                        ? cellAt(n, i)
                        : withChartUnit(formatDataValue(valueAt(n, i), formatLocale), unit)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </ChartTableWrap>
  );

  return (
    <>
      {title || toggle ? (
        <div {...slot(slots, "head", classNames)}>
          {title ? (
            <div {...slot(slots, "title", classNames)} id={titleId}>
              {title}
            </div>
          ) : null}
          {view !== "both" ? (
            <KapiSegmented
              aria-label={text.view}
              items={
                [
                  { id: "chart", label: text.chartView },
                  { id: "table", label: text.tableView }
                ] satisfies KapiSegmentedItem<KapiChartToggleView>[]
              }
              value={view}
              onChange={onViewChange}
            />
          ) : null}
        </div>
      ) : null}

      {empty ? (
        <p {...slot(slots, "empty", classNames, "kapi-muted")}>{text.empty}</p>
      ) : view === "table" ? (
        table()
      ) : (
        <>
          {legend && series.length > 1 ? (
            <ul {...slot(slots, "legend", classNames)}>
              {series.map((s, n) => (
                <li key={s.id} {...slot(slots, "legenditem", classNames)}>
                  <ChartSwatch slots={slots} classNames={classNames} index={n} colorAt={colorAt} />
                  {s.label}
                  {legendDetail ? <span className="kapi-muted">{legendDetail(n)}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          {children}
          {view === "both" ? table() : null}
        </>
      )}
    </>
  );
};

/** El `useId` de la cáscara, para que el gráfico ate su título sin repetir el hook. */
export const useChartTitleId = () => useId();
