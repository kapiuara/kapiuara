import { type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { isFamilyTone, type KapiFamilyTone } from "../tone";
import { useLabels } from "../locale/KapiLocaleProvider";
import { formatDataValue } from "../../hooks/numberFormatLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { chartVars } from "./chartFrame";
import { areaPath, linePath, linePoints } from "./lineChartLogic";
import { sparklineLabel, sparklineMax, type KapiSparklineLabelParts } from "./sparklineLogic";
import "./KapiSparkline.css";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { SPARKLINE_SLOTS } from "./sparklineSlots";

/** Textos del sparkline: sólo su nombre accesible. */
export type KapiSparklineLabels = KapiSparklineLabelParts;

export const DEFAULT_SPARKLINE_LABELS: KapiSparklineLabels = {
  trend: "Tendencia",
  up: "sube",
  down: "baja",
  flat: "estable",
  from: "de",
  to: "a"
};

/** Clases por parte del sparkline: `classNames={{ line: "mi-clase" }}`. Se SUMAN a las propias. */
export type KapiSparklineClassNames = KapiClassNames<"sparkline">;

// `slot` es un atributo nativo (shadow DOM), así que se omite del tipo nativo: la convención
// del repo para una prop propia que choca con uno nativo.
export type KapiSparklineProps = Omit<HTMLAttributes<HTMLSpanElement>, "children" | "slot"> & {
  /** Los valores, en orden. Lo no finito se lee como cero. */
  values: readonly number[];
  /**
   * Slot de la paleta de datos, 1-based, igual que en los otros gráficos. Con `tone` el color
   * sale de un color de estado en vez de la paleta. @default 1
   */
  slot?: number | undefined;
  /**
   * Usa un color de estado en vez de la paleta. Es para cuando la línea **significa** algo —una
   * métrica que empeoró—, no para distinguirla de otra: para eso está `slot`.
   */
  tone?: "success" | "warning" | "danger" | "info" | KapiFamilyTone | undefined;
  /** Rellena el área bajo la línea. @default false */
  area?: boolean | undefined;
  /** Marca el último punto, que es donde se lee «dónde quedó». @default true */
  last?: boolean | undefined;
  /** Textos propios; pisan al provider y a los defaults. */
  labels?: KapiLabelsOverride<KapiSparklineLabels> | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Clases por parte, para tematizar sin tocar el CSS; se suman a las internas. */
  classNames?: KapiSparklineClassNames | undefined;
};

/**
 * Línea de tendencia en miniatura, sin ejes ni leyenda, para meter al lado de un número.
 *
 * **Se nombra solo.** Un sparkline no tiene eje ni leyenda, así que su nombre accesible es lo
 * único que un lector de pantalla recibe: se arma del dato («Tendencia: sube, de 820 a 1380») en
 * vez de obligar al consumidor a escribirlo, que es el camino seguro a que quede sin nombre. Se
 * pisa con `aria-label`, o se silencia con `aria-hidden` cuando el texto de al lado ya lo dice.
 *
 * **El eje llega hasta el máximo, sin redondear**: un sparkline no tiene ticks que alinear, y
 * estirar hasta un número redondo sólo achataría la forma, que es lo único que tiene para decir.
 */
export function KapiSparkline({
  values,
  // La prop pública se llama `slot` (como en los otros gráficos) y chocaría con el helper `slot()`.
  slot: paletteSlot = 1,
  tone,
  area = false,
  last = true,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiSparklineProps) {
  const text = useLabels("sparkline", DEFAULT_SPARKLINE_LABELS, labels);
  const max = sparklineMax(values);
  const points = linePoints(values, max);
  const end = points[points.length - 1];
  // `slot` es 1-based en la prop pública y 0-based en `chartVars`, como en el resto de la familia:
  // la conversión pasa por un solo lugar en vez de repetir la plantilla del token.
  const paleta = chartVars({ slot: Math.max(1, Math.floor(paletteSlot)) - 1 }) as Record<string, string>;
  // Con una familia propia el color sale de `--kapi-tone`, no de `var(--kapi-<nombre>)`, que no
  // existe: antes el trazo se quedaba sin color en vez de tomar el de la marca.
  const family = useToneLook("KapiSparkline", tone);
  const color = isFamilyTone(tone)
    ? "var(--kapi-tone)"
    : tone
      ? `var(--kapi-${tone})`
      : (paleta["--kapi-chart-slot"] as string);

  return (
    <span
      {...rest}
      ref={ref}
      {...slot(SPARKLINE_SLOTS, "root", classNames, className)}
      role="img"
      aria-label={rest["aria-label"] ?? sparklineLabel(values, text, formatDataValue)}
      style={{ ...family.style, "--kapi-chart-slot": color, ...rest.style } as CSSProperties}
    >
      <svg
        {...slot(SPARKLINE_SLOTS, "svg", classNames)}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        {area ? <path {...slot(SPARKLINE_SLOTS, "area", classNames)} d={areaPath(points)} /> : null}
        <path
          {...slot(SPARKLINE_SLOTS, "line", classNames)}
          d={linePath(points)}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {last && end ? (
        <span {...slot(SPARKLINE_SLOTS, "last", classNames)} style={chartVars({ x: end.x, y: end.y })} />
      ) : null}
    </span>
  );
}
