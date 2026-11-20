import type { HTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";
import { colStyle, type KapiColOrder, type KapiResponsive } from "./gridSpanLogic";
import "./gridSpan.css";

export type KapiColProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Pistas que ocupa. Un número vale desde `xs`; un objeto, por breakpoint y mobile-first
   * (`{ xs: 6, md: 4 }`: 6 hasta `md`, 4 desde `md`). Sin valor ocupa toda la fila. Un valor sobre
   * `columns` crea pistas implícitas: no lo hagas.
   */
  span?: KapiResponsive<number> | undefined;
  /** Pistas vacías antes de la columna. Mismo formato que `span`; `0` cancela un offset de un breakpoint menor. */
  offset?: KapiResponsive<number> | undefined;
  /** Posición visual en la fila: un número, o `"first"` / `"last"`. Mismo formato que `span`. Default 0. */
  order?: KapiResponsive<KapiColOrder> | undefined;
};

/**
 * Columna de un `KapiGrid` con `columns`. Escribe sólo custom properties (`--kapi-col-span-md`…): el
 * layout lo resuelve `gridSpan.css`, así una app puede pisarlo con CSS común en un breakpoint.
 * Tiene que ser hijo directo de la grilla.
 */
export const KapiCol = ({ span, offset, order, className, style, ref, children, ...rest }: KapiColProps) => (
  <div
    {...rest}
    ref={ref}
    className={joinClasses("kapi-col", className)}
    style={{ ...colStyle({ span, offset, order }), ...style }}
  >
    {children}
  </div>
);
