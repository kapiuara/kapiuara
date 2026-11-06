import type { HTMLAttributes, Ref } from "react";
import { gridProps, type KapiGap } from "./layoutPrimitives";
import "./layout-primitives.css";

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
};

/** Grilla responsive: columnas fijas (`cols`) o fluidas por ancho mínimo (`min`). */
export function KapiGrid({
  gap,
  min,
  cols,
  responsive = false,
  className,
  style,
  children,
  ...rest
}: KapiGridProps) {
  const grid = (
    <div {...rest} {...gridProps({ gap, min, cols, responsive, className, style })}>
      {children}
    </div>
  );
  return responsive ? <div className="kapi-gridx-cq">{grid}</div> : grid;
}
