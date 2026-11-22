import type { HTMLAttributes, Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { HIGHLIGHT_SLOTS } from "./highlightSlots";
import { splitByQuery } from "./highlightLogic";
import "./display.css";

export type { KapiHighlightSegment } from "./highlightLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<span>` raíz. */
export type KapiHighlightProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` raíz. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** El texto completo, tal como se tiene que leer. */
  text: string;
  /** Lo que se busca. Se compara LITERALMENTE, nunca como expresión regular. */
  query?: string | undefined;
  /** Distingue mayúsculas de minúsculas. @default false */
  caseSensitive?: boolean | undefined;
  /** Clases por parte (`root`, `hit`). Se suman a las propias. */
  classNames?: KapiClassNames<"highlight"> | undefined;
};

/**
 * Resalta las apariciones de `query` dentro de `text`. Es lo que pide un resultado de búsqueda.
 *
 * Usa `<mark>`, que es el elemento que existe justo para esto: un lector de pantalla puede
 * anunciar el tramo marcado, cosa que un `<span>` con fondo amarillo no hace. El texto completo
 * se lee igual, marcado o no, porque los segmentos reconstruyen el original carácter por carácter.
 *
 * NO es `KapiAnnotation`, que marca un TÉRMINO con explicación al pasar o enfocar. Esto no es
 * interactivo ni explica nada: señala dónde apareció lo que buscaste.
 */
export function KapiHighlight({
  text,
  query = "",
  caseSensitive = false,
  classNames,
  className,
  ...rest
}: KapiHighlightProps) {
  const partes = splitByQuery(text, query, caseSensitive);
  return (
    <span {...rest} {...slot(HIGHLIGHT_SLOTS, "root", classNames, className)}>
      {partes.map((parte, i) =>
        parte.match ? (
          <mark key={i} {...slot(HIGHLIGHT_SLOTS, "hit", classNames)}>
            {parte.text}
          </mark>
        ) : (
          // Sin envoltorio: un `<span>` por tramo no aporta nada y ensucia el árbol.
          parte.text
        )
      )}
    </span>
  );
}
