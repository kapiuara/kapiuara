import type { CSSProperties, HTMLAttributes, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import { joinClasses } from "../rootProps";
import {
  textClasses,
  truncateLines,
  type KapiTextAlign,
  type KapiTextBreak,
  type KapiTextLeading,
  type KapiTextSize,
  type KapiTextTone,
  type KapiTextWeight
} from "./textLogic";
import "./typography.css";

/** Elementos que puede dibujar `KapiText`: sólo los de texto, no contenedores ni tablas. */
export type KapiTextElement = "p" | "span" | "div" | "small" | "strong" | "em" | "code" | "kbd";

export type KapiTextProps = HTMLAttributes<HTMLElement> & {
  /** Ref al elemento de texto. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Tamaño, de la escala `--kapi-fs-*`. Sin `size` el texto hereda el de su contexto.
   * @default undefined
   */
  size?: KapiTextSize | undefined;
  /** Color semántico (`KapiTone`). Sin `tone` el texto hereda el color de su contexto. */
  tone?: KapiTextTone | undefined;
  /** Color atenuado de texto secundario. Si llegan `tone` y `muted`, gana `tone`. */
  muted?: boolean | undefined;
  /** Peso de la letra. Sin `weight` hereda el de su contexto. */
  weight?: KapiTextWeight | undefined;
  /** Alineación del texto dentro de su caja. */
  align?: KapiTextAlign | undefined;
  /**
   * Cómo parte una palabra que no entra: `word` sólo la que no cabe, `all` en cualquier carácter
   * (una URL o un hash en una celda de tabla). Sin esto, el corte del contexto.
   */
  break?: KapiTextBreak | undefined;
  /**
   * En la familia monoespaciada (`--kapi-font-mono`), sin el fondo ni el recuadro de `as="code"`:
   * una cita normativa, un identificador o un hash dentro de un texto.
   */
  mono?: boolean | undefined;
  /**
   * Respeta los saltos de línea del texto (`white-space: pre-line`): un texto publicado tal como
   * vino, con sus renglones, sin convertirlo a párrafos. Los espacios repetidos se juntan igual.
   */
  keepLineBreaks?: boolean | undefined;
  /**
   * Interlineado de la escala: `tight` (títulos), `normal` (interfaz), `relaxed` (prosa) o `loose`
   * (lectura larga de un texto normativo). Sin `leading` hereda el de su contexto.
   */
  leading?: KapiTextLeading | undefined;
  /**
   * Corta el texto con elipsis: `true` o `1` en una línea, un número mayor en esa cantidad de líneas.
   * Un texto truncado pasa a ser de bloque, porque el elipsis no actúa en un elemento en línea.
   */
  truncate?: boolean | number | undefined;
  /**
   * Elemento que se dibuja. `code` y `kbd` suman las primitivas `.kapi-code` y `.kapi-kbd`.
   * @default "p"
   */
  as?: KapiTextElement | undefined;
  /**
   * Dibuja OTRO elemento con el aspecto del texto (un `<label>`, el `<Link>` del router…), como en
   * `KapiButton`: las clases se unen, los estilos se funden y los handlers corren los dos. Gana sobre
   * `as`.
   */
  render?: KapiRender | undefined;
};

/**
 * Texto con el vocabulario del sistema: tamaño de la escala, color semántico, peso y alineación por
 * props con nombre, sin atajos de CSS. Hereda del contexto todo lo que no se pide.
 */
export const KapiText = ({
  size,
  tone,
  muted,
  weight,
  align,
  truncate,
  break: wordBreak,
  mono,
  keepLineBreaks,
  leading,
  as = "p",
  render,
  className,
  style,
  ref,
  children,
  ...rest
}: KapiTextProps) => {
  const lines = truncateLines(truncate);
  // Una familia sin registrar vuelve como `undefined` (hereda el color) y avisa en desarrollo.
  const family = useToneLook("KapiText", tone);
  const propias: SlotProps = {
    className: joinClasses(
      ...textClasses({
        size,
        tone: family.tone,
        muted,
        weight,
        align,
        truncate,
        wordBreak,
        mono,
        keepLineBreaks,
        leading
      }),
      as === "code" && "kapi-code",
      as === "kbd" && "kapi-kbd",
      className
    ),
    style: (lines === undefined && !family.style
      ? style
      : {
          ...(lines === undefined ? {} : { ["--kapi-text-lines" as string]: lines }),
          ...family.style,
          ...style
        }) as CSSProperties | undefined,
    ...rest
  };
  const Tag = as;
  return renderSlot(render, propias, { ref, children }, (props) => <Tag {...props} />);
};
