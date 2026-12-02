import type { HTMLAttributes, Ref } from "react";
import { clusterProps, type KapiGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiCenterProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Espacio entre hijos: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
};

/**
 * Centra su contenido en los dos ejes. Es `KapiCluster` con `justify="center"`, `align="center"` y sin
 * salto de línea, fijado: no hay un motor de layout nuevo, sólo el nombre de un caso que se pide mucho.
 */
export function KapiCenter({ gap, className, style, children, ...rest }: KapiCenterProps) {
  const props = clusterProps({
    gap,
    justify: "center",
    align: "center",
    wrap: false,
    className: className === undefined ? "kapi-center" : `kapi-center ${className}`,
    style
  });
  return (
    <div {...rest} {...props}>
      {children}
    </div>
  );
}
