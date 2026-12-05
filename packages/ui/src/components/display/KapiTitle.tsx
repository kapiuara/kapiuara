import type { CSSProperties, ElementType, HTMLAttributes, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { joinClasses } from "../rootProps";
import {
  TITLE_DEFAULT_SIZE,
  textClasses,
  truncateLines,
  type KapiTextAlign,
  type KapiTextSize,
  type KapiTextTone,
  type KapiTextWeight,
  type KapiTitleLevel
} from "./textLogic";
import "./typography.css";

/**
 * Elementos que puede dibujar `KapiTitle` con `as` en vez del encabezado: el aspecto de un título en
 * algo que NO es un encabezado. Otro nivel de encabezado va en `level`, no acá.
 */
export type KapiTitleElement = "p" | "div" | "span" | "legend";

export type KapiTitleProps = HTMLAttributes<HTMLElement> & {
  /** Ref al `<h1>`–`<h6>` (o al elemento de `as`). */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Dibuja otro elemento con el aspecto del título, sin que sea un encabezado: el título de una
   * tarjeta que no debe entrar al índice de la página, el `<legend>` de un `fieldset`. `level` sigue
   * eligiendo el tamaño por defecto.
   */
  as?: KapiTitleElement | undefined;
  /**
   * Nivel del encabezado (`h1` a `h6`): es la estructura del documento, lo que leen los lectores de
   * pantalla. NO decide el tamaño; para eso está `size`.
   * @default 2
   */
  level?: KapiTitleLevel | undefined;
  /**
   * Tamaño visual, de la escala `--kapi-fs-*`, independiente del nivel: un `h2` puede verse chico sin
   * romper la jerarquía. Sin `size`, cada nivel trae el suyo.
   */
  size?: KapiTextSize | undefined;
  /** Color semántico (`KapiTone`). Sin `tone` el título usa la tinta del sistema. */
  tone?: KapiTextTone | undefined;
  /**
   * Peso de la letra.
   * @default "bold"
   */
  weight?: KapiTextWeight | undefined;
  /** Alineación del texto dentro de su caja. */
  align?: KapiTextAlign | undefined;
  /** Corta con elipsis: `true` o `1` en una línea, un número mayor en esa cantidad de líneas. */
  truncate?: boolean | number | undefined;
};

/**
 * Encabezado. El nivel (`level`) y el tamaño visual (`size`) son props separadas a propósito: elegir
 * `h4` para que se vea chico rompe la estructura que usan los lectores de pantalla.
 */
export const KapiTitle = ({
  as,
  level = 2,
  size,
  tone,
  weight,
  align,
  truncate,
  className,
  style,
  ref,
  ...rest
}: KapiTitleProps) => {
  // `ElementType`: a union of intrinsic tags would type the props as the INTERSECTION of the
  // elements. The prop types already limit `as` and `level`.
  const Tag = (as ?? `h${level}`) as ElementType;
  const lines = truncateLines(truncate);
  // Una familia sin registrar vuelve como `undefined` (la tinta del sistema) y avisa en desarrollo.
  const family = useToneLook("KapiTitle", tone);
  return (
    <Tag
      {...rest}
      ref={ref}
      className={joinClasses(
        ...textClasses({
          size: size ?? TITLE_DEFAULT_SIZE[level],
          tone: family.tone,
          weight,
          align,
          truncate
        }),
        "kapi-heading",
        className
      )}
      style={
        (lines === undefined && !family.style
          ? style
          : {
              ...(lines === undefined ? {} : { ["--kapi-text-lines" as string]: lines }),
              ...family.style,
              ...style
            }) as CSSProperties | undefined
      }
    />
  );
};
