import type { HTMLAttributes } from "react";
import {
  clusterProps,
  type KapiuaraClusterAlign,
  type KapiuaraClusterJustify,
  type KapiuaraGap
} from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiuaraClusterProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: KapiuaraGap;
  /** Distribución en el eje principal (`justify-content`). */
  justify?: KapiuaraClusterJustify;
  /** Alineación en el eje cruzado (`align-items`). Default `center`. */
  align?: KapiuaraClusterAlign;
  /** Si los hijos saltan de línea. Default `true`. */
  wrap?: boolean;
};

/** Fila horizontal que envuelve (flex row wrap). */
export function KapiuaraCluster({
  gap,
  justify,
  align,
  wrap,
  className,
  style,
  children,
  ...rest
}: KapiuaraClusterProps) {
  return (
    <div {...rest} {...clusterProps({ gap, justify, align, wrap, className, style })}>
      {children}
    </div>
  );
}
