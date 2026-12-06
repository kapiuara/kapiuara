import type { CSSProperties, HTMLAttributes, Ref } from "react";
import type { KapiHeight } from "../scaleLogic";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import { joinClasses } from "../rootProps";
import { resolveWidth, type KapiWidth } from "../scaleLogic";
import { boxStyle, type KapiGap } from "./layoutPrimitives";
import "./KapiBox.css";

/** Elementos que puede dibujar `KapiBox`: contenedores y secciones, no texto ni tablas. */
export type KapiBoxElement =
  "div" | "section" | "article" | "aside" | "header" | "footer" | "main" | "nav" | "span";

export type KapiBoxProps = HTMLAttributes<HTMLElement> & {
  /** Ref al elemento raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Elemento que se dibuja.
   * @default "div"
   */
  as?: KapiBoxElement | undefined;
  /**
   * Relleno interno en los cuatro lados: un nombre de la escala (`"xs"` … `"xl"`), número = px o largo CSS CON unidad
   * (`"1rem"`, `"var(--kapi-space-8)"`). Un string sin unidad (`"16"`) lo descarta el navegador en
   * silencio; lo caza `gapSource.test.ts`. Sin `pad` no hay relleno.
   */
  pad?: KapiGap | undefined;
  /** Relleno a izquierda y derecha; pisa a `pad` en ese eje. */
  padX?: KapiGap | undefined;
  /** Relleno arriba y abajo; pisa a `pad` en ese eje. */
  padY?: KapiGap | undefined;
  /** Relleno de arriba; pisa a `padY` y a `pad` en ese lado. */
  padTop?: KapiGap | undefined;
  /** Relleno de abajo; pisa a `padY` y a `pad` en ese lado. */
  padBottom?: KapiGap | undefined;
  /**
   * Alto mínimo: un nombre de uso (`"row"` 64px, `"panel"` un visor dentro de una tarjeta, `"viewer"`
   * el visor principal de la página). Número = px o largo CSS siguen andando, en desuso. Reserva el lugar de algo que llega después (la
   * página de un PDF mientras se dibuja), así el layout no salta.
   */
  minHeight?: KapiHeight | undefined;
  /**
   * Medida: ancho máximo de la caja, que ocupa todo el ancho hasta ahí. Un nombre de la escala
   * (`"sm"` … `"xl"`) o de uso (`"narrow"` 420px, `"form"` 620px, `"reading"` 720px). `"full"` u
   * omitido: sin tope. Número = px o largo CSS siguen andando, en desuso.
   */
  maxWidth?: KapiWidth | undefined;
  /**
   * Dentro de un `KapiCluster` (o cualquier fila flex): toma el ancho libre y puede encoger por debajo
   * de su contenido (`flex: 1; min-width: 0`).
   */
  grow?: boolean | undefined;
  /**
   * `false`: dentro de una fila flex conserva su ancho y no encoge (`flex-shrink: 0`).
   * @default true
   */
  shrink?: boolean | undefined;
  /** Dibuja OTRO elemento con las clases de la caja, como en `KapiButton`. Gana sobre `as`. */
  render?: KapiRender | undefined;
};

/**
 * Caja neutra: un elemento con `ref`, passthrough nativo, `as` y `render`. No es un contenedor de
 * layout —para apilar o alinear hijos están `KapiStack`, `KapiCluster`, `KapiGrid` y `KapiCenter`—.
 */
export const KapiBox = ({
  as = "div",
  pad,
  padX,
  padY,
  padTop,
  padBottom,
  minHeight,
  maxWidth,
  grow = false,
  shrink = true,
  render,
  className,
  style,
  ref,
  children,
  ...rest
}: KapiBoxProps) => {
  const medida = maxWidth === "full" ? undefined : resolveWidth(maxWidth);
  const propias: SlotProps = {
    className: joinClasses(
      "kapi-box",
      medida !== undefined && "kapi-box--measure",
      grow && "kapi-box--grow",
      !shrink && "kapi-box--no-shrink",
      className
    ),
    style: boxStyle({
      pad,
      padX,
      padY,
      padTop,
      padBottom,
      minHeight,
      style: medida === undefined ? style : ({ "--kapi-box-max": medida, ...style } as CSSProperties)
    }),
    ...rest
  };
  const Tag = as;
  return renderSlot(render, propias, { ref, children }, (props) => <Tag {...props} />);
};
