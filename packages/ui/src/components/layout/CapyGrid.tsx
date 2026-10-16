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
};

/** Grilla responsive: columnas fijas (`cols`) o fluidas por ancho mínimo (`min`). */
export function CapyGrid({ gap, min, cols, className, style, children, ...rest }: CapyGridProps) {
  return (
    <div {...rest} {...gridProps({ gap, min, cols, className, style })}>
      {children}
    </div>
  );
}
