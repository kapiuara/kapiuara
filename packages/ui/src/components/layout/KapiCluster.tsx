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
  /** Espacio entre hijos: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
  /** Distribución en el eje principal (`justify-content`). */
  justify?: KapiClusterJustify | undefined;
  /** Alineación en el eje cruzado (`align-items`). Default `center`. */
  align?: KapiClusterAlign | undefined;
  /** Si los hijos saltan de línea. Default `true`. */
  wrap?: boolean | undefined;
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
