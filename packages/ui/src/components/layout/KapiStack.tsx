import { joinClasses } from "../rootProps";
import type { ElementType, HTMLAttributes, Ref } from "react";
import type { KapiHeight } from "../scaleLogic";
import {
  stackProps,
  type KapiAlign,
  type KapiGap,
  type KapiLayoutDensity,
  type KapiLayoutElement
} from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiStackProps = HTMLAttributes<HTMLElement> & {
  /** Ref al elemento raíz (`<div>` salvo que `as` diga otro). */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Elemento que se dibuja: una lista (`"ul"`, con `<li>` adentro), una sección, un formulario. La
   * pila es la misma; cambia lo que lee un lector de pantalla.
   * @default "div"
   */
  as?: KapiLayoutElement | undefined;
  /**
   * Densidad con nombre: `none` pega (dos renglones de un dato), `compact` junta, `relaxed` separa. Sin esto, el espacio lo decide el
   * contexto (la columna de la página, un formulario, un diálogo, una pila dentro de otra).
   */
  density?: KapiLayoutDensity | undefined;
  /**
   * Espacio entre hijos, en desuso: el espacio lo decide el contexto (20px en la columna de la página,
   * 16px en un formulario, 8px en un diálogo o dentro de otra pila; 12px si no hay contexto) y
   * `density` lo ajusta con nombre. Un nombre de la escala, número = px o largo CSS siguen andando.
   */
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
  /**
   * Alto mínimo: un nombre de uso (`"row"` 64px, `"panel"` un visor dentro de una tarjeta, `"viewer"`
   * el visor principal de la página). Número = px o largo CSS siguen andando, en desuso. Reserva el lugar de algo que llega después, así
   * el layout no salta. Gana sobre el `min-height: 0` de `fill`.
   */
  minHeight?: KapiHeight | undefined;
};

/** Pila vertical (flex column). */
export function KapiStack({
  as = "div",
  gap,
  density,
  align,
  fill,
  minHeight,
  className,
  style,
  children,
  ...rest
}: KapiStackProps) {
  // `ElementType`: a union of intrinsic tags would type the props as the INTERSECTION of the
  // elements (a `ref` to `HTMLElement` stops fitting a `<div>`). The prop type already limits `as`.
  const Tag = as as ElementType;
  return (
    <Tag
      {...rest}
      {...stackProps({
        gap,
        align,
        fill,
        minHeight,
        className: joinClasses(density && `kapi-stackx--${density}`, className),
        style
      })}
    >
      {children}
    </Tag>
  );
}
