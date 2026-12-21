import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { seriesColor } from "./pieChartLogic";
import { SERIES_SWATCH_SLOTS } from "./seriesSwatchSlots";
import "./KapiSeriesSwatch.css";

/** Clases por parte de la muestra: `classNames={{ mark: "mi-clase" }}`. Se SUMAN a las propias. */
export type KapiSeriesSwatchClassNames = KapiClassNames<"seriesSwatch">;

export type KapiSeriesSwatchProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /**
   * Número de la serie, desde 1: la serie N toma `--kapi-series-N`, el mismo color que le dan los
   * gráficos. La paleta tiene ocho slots de orden fijo y no cicla: fuera de 1..8 (o con un número
   * no entero) la muestra toma el neutro de «Otros», el mismo que la porción que junta el resto en
   * `KapiPieChart`.
   */
  series: number;
  /** Texto al lado de la muestra, con tinta y no con el color del dato. Sin él, sólo la muestra. */
  label?: ReactNode | undefined;
  /** Ref a la raíz. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Clases por parte, para tematizar sin tocar el CSS; se suman a las internas. */
  classNames?: KapiSeriesSwatchClassNames | undefined;
};

/**
 * La muestra de color de una serie, suelta, para armar una leyenda propia fuera de los gráficos
 * (un gráfico hecho a mano, una tabla que nombra las series de un gráfico vecino).
 *
 * El cuadrito es decorativo (`aria-hidden`): el color solo no identifica una serie, así que lo que
 * se anuncia es la etiqueta. Sin `label`, el texto que la nombra lo pone quien la usa al lado.
 */
export function KapiSeriesSwatch({
  series,
  label,
  classNames,
  className,
  ref,
  ...rest
}: KapiSeriesSwatchProps) {
  return (
    <span {...rest} ref={ref} {...slot(SERIES_SWATCH_SLOTS, "root", classNames, className)}>
      <span
        {...slot(SERIES_SWATCH_SLOTS, "mark", classNames)}
        aria-hidden="true"
        // Dato, no diseño: qué slot de la paleta. Misma variable que usan los gráficos.
        style={{ "--kapi-chart-slot": seriesColor(series - 1) } as CSSProperties}
      />
      {label === undefined || label === null ? null : (
        <span {...slot(SERIES_SWATCH_SLOTS, "label", classNames)}>{label}</span>
      )}
    </span>
  );
}
