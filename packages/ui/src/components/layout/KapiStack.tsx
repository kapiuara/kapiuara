import type { HTMLAttributes, Ref } from "react";
import { stackProps, type KapiAlign, type KapiGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiStackProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Espacio entre hijos: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS. Default 12px (`"sm"`). */
  gap?: KapiGap | undefined;
  /** Alineación en el eje horizontal (`align-items`). */
  align?: KapiAlign | undefined;
  /**
   * Ocupa el alto que le deja su padre flex, para que UN hijo crezca y scrollee adentro en vez de
   * empujar el scroll a la página.
   *
   * Es el chasis de una pantalla de listado: con `fill` acá y `fill` en `KapiTable`, el pie con el
   * total y el paginador queda SIEMPRE a la vista. Sin esto hay que escribir a mano
   * `flex: 1; min-height: 0`, y el `min-height` es el que nadie recuerda: sin él la pila no puede
   * encogerse y el scroll se va a la página.
   *
   * El padre tiene que tener alto. `KapiShell` ya se lo da a su contenido.
   */
  fill?: boolean | undefined;
};

/** Pila vertical (flex column). */
export function KapiStack({ gap, align, fill, className, style, children, ...rest }: KapiStackProps) {
  return (
    <div {...rest} {...stackProps({ gap, align, fill, className, style })}>
      {children}
    </div>
  );
}
