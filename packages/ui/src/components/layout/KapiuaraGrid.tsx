import type { HTMLAttributes } from "react";
import { gridProps, type KapiuaraGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiuaraGridProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre celdas: número = px, string = largo CSS. Default 12px. */
  gap?: KapiuaraGap;
  /** Ancho mínimo de columna (número = px, string = largo CSS): `auto-fit` + `minmax`. Default 220px. */
  min?: number | string;
  /** Cantidad fija de columnas. Si se pasan `cols` y `min`, gana `cols`. */
  cols?: number;
  /**
   * Responde al ancho de su contenedor (container queries) en vez del viewport: con `cols`, baja a
   * 2 columnas bajo 768px y a 1 bajo 480px. Envuelve la grilla en un `div.kapiuara-gridx-cq`
   * (`container: kapiuara-grid`), que también pueden consultar los hijos. Default `false`.
   */
  responsive?: boolean;
};

/** Grilla responsive: columnas fijas (`cols`) o fluidas por ancho mínimo (`min`). */
export function KapiuaraGrid({
  gap,
  min,
  cols,
  responsive = false,
  className,
  style,
  children,
  ...rest
}: KapiuaraGridProps) {
  const grid = (
    <div {...rest} {...gridProps({ gap, min, cols, responsive, className, style })}>
      {children}
    </div>
  );
  return responsive ? <div className="kapiuara-gridx-cq">{grid}</div> : grid;
}
