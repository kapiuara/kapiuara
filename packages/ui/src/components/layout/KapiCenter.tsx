import type { HTMLAttributes, Ref } from "react";
import { clusterProps, type KapiGap } from "./layoutPrimitives";
import { joinClasses } from "../rootProps";
import "./layout-primitives.css";

export type KapiCenterProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Espacio entre hijos: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
  /**
   * Ocupa la ventana entera (alto mínimo `100dvh`, con el relleno de página): para una página suelta
   * afuera del marco, como el ingreso. Sólo layout: la superficie es la de la raíz.
   */
  fullScreen?: boolean | undefined;
};

/**
 * Centra su contenido en los dos ejes. Es `KapiCluster` con `justify="center"`, `align="center"` y sin
 * salto de línea, fijado: no hay un motor de layout nuevo, sólo el nombre de un caso que se pide mucho.
 */
export function KapiCenter({
  gap,
  fullScreen = false,
  className,
  style,
  children,
  ...rest
}: KapiCenterProps) {
  const props = clusterProps({
    gap,
    justify: "center",
    align: "center",
    wrap: false,
    className: joinClasses("kapi-center", fullScreen && "kapi-center--screen", className),
    style
  });
  return (
    <div {...rest} {...props}>
      {children}
    </div>
  );
}
