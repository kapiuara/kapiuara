import type { CSSProperties, HTMLAttributes, Ref } from "react";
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

export type KapiTitleProps = HTMLAttributes<HTMLHeadingElement> & {
  /** Ref al `<h1>`–`<h6>`. */
  ref?: Ref<HTMLHeadingElement> | undefined;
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
  const Tag = `h${level}` as const;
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
