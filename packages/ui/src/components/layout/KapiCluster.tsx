import type { ElementType, HTMLAttributes, Ref } from "react";
import type { KapiHeight } from "../scaleLogic";
import {
  clusterProps,
  type KapiClusterAlign,
  type KapiClusterJustify,
  type KapiGap,
  type KapiLayoutElement
} from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiClusterProps = HTMLAttributes<HTMLElement> & {
  /** Ref al elemento raíz (`<div>` salvo que `as` diga otro). */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Elemento que se dibuja: una lista (`"ul"`), un `nav`, un `footer` de acciones. La fila es la
   * misma; cambia lo que lee un lector de pantalla.
   * @default "div"
   */
  as?: KapiLayoutElement | undefined;
  /** Espacio entre hijos: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
  /** Distribución en el eje principal (`justify-content`). */
  justify?: KapiClusterJustify | undefined;
  /** Alineación en el eje cruzado (`align-items`). Default `center`. */
  align?: KapiClusterAlign | undefined;
  /** Si los hijos saltan de línea. Default `true`. */
  wrap?: boolean | undefined;
  /**
   * Alto mínimo: un nombre de uso (`"row"`, el piso de una fila de estado, 64px; `"panel"`; `"viewer"`).
   * Número = px o largo CSS siguen andando, en desuso. La fila no baja de ese alto y sus hijos quedan centrados
   * en él (el `align` por defecto), sin una caja vacía que haga de piso.
   */
  minHeight?: KapiHeight | undefined;
};

/** Fila horizontal que envuelve (flex row wrap). */
export function KapiCluster({
  as = "div",
  gap,
  justify,
  align,
  wrap,
  minHeight,
  className,
  style,
  children,
  ...rest
}: KapiClusterProps) {
  // `ElementType`: a union of intrinsic tags would type the props as the INTERSECTION of the
  // elements (a `ref` to `HTMLElement` stops fitting a `<div>`). The prop type already limits `as`.
  const Tag = as as ElementType;
  return (
    <Tag {...rest} {...clusterProps({ gap, justify, align, wrap, minHeight, className, style })}>
      {children}
    </Tag>
  );
}
