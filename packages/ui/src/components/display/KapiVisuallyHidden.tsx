import type { HTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";

export type KapiVisuallyHiddenProps = HTMLAttributes<HTMLSpanElement> & {
  /** Ref al `<span>`. */
  ref?: Ref<HTMLSpanElement> | undefined;
};

/**
 * Texto que sólo existe para quien usa un lector de pantalla (`.kapi-sr-only`).
 *
 * No es lo mismo que esconderlo: `display: none` y `visibility: hidden` lo sacan también del árbol
 * de accesibilidad, así que nadie lo recibe. Esto lo recorta a un píxel y lo deja en el árbol.
 *
 * Sirve cuando el diseño ya dice algo visualmente que el marcado no dice: el texto de un botón que
 * sólo muestra un ícono, la unidad de un número, a qué columna pertenece una acción de fila, o el
 * encabezado de una sección que se reconoce por su lugar en la página y no por un título escrito.
 *
 * Para lo contrario —algo decorativo que el lector NO debe anunciar— no va esto, va
 * `aria-hidden="true"` sobre el elemento.
 */
export const KapiVisuallyHidden = ({ className, ref, ...rest }: KapiVisuallyHiddenProps) => (
  <span ref={ref} className={joinClasses("kapi-sr-only", className)} {...rest} />
);
KapiVisuallyHidden.displayName = "KapiVisuallyHidden";
