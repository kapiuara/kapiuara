import type { AnchorHTMLAttributes, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import "./KapiHeadingAnchor.css";

/** Textos de `KapiHeadingAnchor`. */
export type KapiHeadingAnchorLabels = {
  /** Nombre accesible del enlace (lo que lee el lector de pantalla en lugar de «#»). */
  link: string;
};

export const DEFAULT_HEADING_ANCHOR_LABELS: KapiHeadingAnchorLabels = {
  link: "Enlace a esta sección"
};

/** Atributos nativos van al `<a>`. */
export type KapiHeadingAnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> & {
  /** Ref al enlace. */
  ref?: Ref<HTMLAnchorElement> | undefined;
  /** El `id` del título al que apunta (sin `#`). */
  target: string;
  /** Textos propios (`link`, el nombre accesible). */
  labels?: KapiLabelsOverride<KapiHeadingAnchorLabels> | undefined;
};

/**
 * El ancla `#` de un título, para copiar el enlace a una sección: va dentro del `<h2>` (después del
 * texto) y aparece al pasar el mouse por el título o al enfocarla con el teclado; en una pantalla
 * táctil se ve siempre. El título lleva el aire de `--kapi-scroll-offset` al saltar a él. Desde el
 * HTML de un Markdown alcanza con la clase: `<a class="kapi-anchorlink" href="#alta">#</a>`.
 *
 * ```tsx
 * <h2 id="alta">Alta de usuarios <KapiHeadingAnchor target="alta" /></h2>
 * ```
 */
export function KapiHeadingAnchor({ target, labels, className, ref, ...rest }: KapiHeadingAnchorProps) {
  const tx = useLabels("headingAnchor", DEFAULT_HEADING_ANCHOR_LABELS, labels);
  return (
    <a
      aria-label={tx.link}
      {...rest}
      ref={ref}
      href={`#${target}`}
      className={joinClasses("kapi-anchorlink", className)}
    >
      #
    </a>
  );
}
