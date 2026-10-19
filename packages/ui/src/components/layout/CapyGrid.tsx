import type { HTMLAttributes } from "react";
import { gridProps, type CapyGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type CapyGridProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre celdas: número = px, string = largo CSS. Default 12px. */
  gap?: CapyGap;
  /** Ancho mínimo de columna (número = px, string = largo CSS): `auto-fit` + `minmax`. Default 220px. */
  min?: number | string;
  /** Cantidad fija de columnas. Si se pasan `cols` y `min`, gana `cols`. */
  cols?: number;
  /**
   * Responde al ancho de su contenedor (container queries) en vez del viewport: con `cols`, baja a
   * 2 columnas bajo 768px y a 1 bajo 480px. Envuelve la grilla en un `div.capy-gridx-cq`
   * (`container: capy-grid`), que también pueden consultar los hijos. Default `false`.
   */
  responsive?: boolean;
};

/** Grilla responsive: columnas fijas (`cols`) o fluidas por ancho mínimo (`min`). */
export function CapyGrid({
  gap,
  min,
  cols,
  responsive = false,
  className,
  style,
  children,
  ...rest
}: CapyGridProps) {
  const grid = (
    <div {...rest} {...gridProps({ gap, min, cols, responsive, className, style })}>
      {children}
    </div>
  );
  return responsive ? <div className="capy-gridx-cq">{grid}</div> : grid;
}
