import type { HTMLAttributes, Ref } from "react";
import {
  clusterProps,
  type KapiClusterAlign,
  type KapiClusterJustify,
  type KapiGap
} from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiClusterProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: KapiGap;
  /** Distribución en el eje principal (`justify-content`). */
  justify?: KapiClusterJustify;
  /** Alineación en el eje cruzado (`align-items`). Default `center`. */
  align?: KapiClusterAlign;
  /** Si los hijos saltan de línea. Default `true`. */
  wrap?: boolean;
};

/** Fila horizontal que envuelve (flex row wrap). */
export function KapiCluster({
  gap,
  justify,
  align,
  wrap,
  className,
  style,
  children,
  ...rest
}: KapiClusterProps) {
  return (
    <div {...rest} {...clusterProps({ gap, justify, align, wrap, className, style })}>
      {children}
    </div>
  );
}
