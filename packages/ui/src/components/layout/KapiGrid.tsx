import { useRef, type HTMLAttributes, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { joinClasses } from "../rootProps";
import { gridSpanStyle, normalizeColumns, type KapiBreakpoint } from "./gridSpanLogic";
import { gridProps, type KapiGap } from "./layoutPrimitives";
import { useGridBreakpoint } from "./useGridBreakpoint";
import "./layout-primitives.css";
import "./gridSpan.css";

export type KapiGridProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz de la grilla. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Espacio entre celdas: número = px, string = largo CSS. Default 12px. */
  gap?: KapiGap | undefined;
  /** Ancho mínimo de columna (número = px, string = largo CSS): `auto-fit` + `minmax`. Default 220px. */
  min?: number | string | undefined;
  /** Cantidad fija de columnas. Si se pasan `cols` y `min`, gana `cols`. */
  cols?: number | undefined;
  /**
   * Responde al ancho de su contenedor (container queries) en vez del viewport: con `cols`, baja a
   * 2 columnas bajo 768px y a 1 bajo 480px. Envuelve la grilla en un `div.kapi-gridx-cq`
   * (`container: kapi-grid`), que también pueden consultar los hijos. Default `false`.
   */
  responsive?: boolean | undefined;
  /**
   * Grilla por columnas (12 es el valor de Bootstrap): los hijos son `KapiCol` con `span`, `offset` y
   * `order` por breakpoint. Gana sobre `cols`, `min` y `responsive`. Los breakpoints miden el ancho de
   * la propia grilla, no el de la ventana. Todo pasa por custom properties, no por `grid-template-columns`.
   */
  columns?: number | undefined;
  /**
   * Umbrales propios (px de ancho de la grilla) para los breakpoints de `columns`; los que falten
   * quedan en 0 / 576 / 768 / 992 / 1200 / 1400. Sólo cuentan con `columns`. Con esto la grilla se mide
   * con `ResizeObserver` y escribe `data-kapi-bp`; sin esto lo decide CSS y no hay JS.
   */
  breakpoints?: Partial<Record<KapiBreakpoint, number>> | undefined;
};

/**
 * Grilla responsive: columnas fijas (`cols`), fluidas por ancho mínimo (`min`) o por columnas con
 * `span` por breakpoint (`columns` + `KapiCol`).
 */
export function KapiGrid({
  gap,
  min,
  cols,
  responsive = false,
  columns,
  breakpoints,
  className,
  style,
  ref,
  children,
  ...rest
}: KapiGridProps) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const refs = useMergedRefs<HTMLDivElement>(innerRef, ref);
  const tracks = normalizeColumns(columns);
  const active = useGridBreakpoint(innerRef, tracks === undefined ? undefined : breakpoints);

  if (tracks !== undefined) {
    return (
      <div
        {...rest}
        ref={refs}
        className={joinClasses("kapi-gridx", "kapi-gridx--span", className)}
        data-kapi-bp={active}
        style={{ ...gridSpanStyle(tracks, gap), ...style }}
      >
        {children}
      </div>
    );
  }
  const grid = (
    <div ref={refs} {...rest} {...gridProps({ gap, min, cols, responsive, className, style })}>
      {children}
    </div>
  );
  return responsive ? <div className="kapi-gridx-cq">{grid}</div> : grid;
}
