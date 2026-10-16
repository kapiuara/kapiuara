import type { HTMLAttributes } from "react";
import {
  clusterProps,
  type CapyClusterAlign,
  type CapyClusterJustify,
  type CapyGap
} from "./layoutPrimitives";
import "./layout-primitives.css";

export type CapyClusterProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: CapyGap;
  /** Distribución en el eje principal (`justify-content`). */
  justify?: CapyClusterJustify;
  /** Alineación en el eje cruzado (`align-items`). Default `center`. */
  align?: CapyClusterAlign;
  /** Si los hijos saltan de línea. Default `true`. */
  wrap?: boolean;
};

/** Fila horizontal que envuelve (flex row wrap). */
export function CapyCluster({
  gap,
  justify,
  align,
  wrap,
  className,
  style,
  children,
  ...rest
}: CapyClusterProps) {
  return (
    <div {...rest} {...clusterProps({ gap, justify, align, wrap, className, style })}>
      {children}
    </div>
  );
}
