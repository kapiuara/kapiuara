import type { CSSProperties, Ref } from "react";

/**
 * Atributos nativos mínimos que acepta todo componente cuyo elemento visible no es un elemento
 * plano propio (portaleado, compuesto o con varias raíces). Cada componente documenta en qué
 * elemento caen; `ref` llega al mismo elemento que `className` (`El` es su tipo). Los componentes con
 * un elemento raíz plano aceptan además el resto de los atributos nativos (`data-*`, `aria-*`, handlers).
 */
export type KapiRootProps<El extends HTMLElement = HTMLElement> = {
  /** Clase extra de la superficie visible (se une a las clases propias). */
  className?: string | undefined;
  /** Estilos en línea de la superficie visible. */
  style?: CSSProperties | undefined;
  /** `id` de la superficie visible. */
  id?: string | undefined;
  /** Ref a la superficie visible (el mismo elemento que recibe `className`). */
  ref?: Ref<El> | undefined;
};

/** Une clases ignorando las vacías. Pura. */
export const joinClasses = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(" ");
