import type { CSSProperties } from "react";

/**
 * Atributos nativos mínimos que acepta todo componente cuyo elemento visible no es un elemento
 * plano propio (portaleado, compuesto o con varias raíces). Cada componente documenta en qué
 * elemento caen. Los componentes con un elemento raíz plano aceptan además el resto de los
 * atributos nativos (`data-*`, `aria-*`, handlers).
 */
export type CapyRootProps = {
  className?: string;
  style?: CSSProperties;
  id?: string;
};

/** Une clases ignorando las vacías. Pura. */
export const joinClasses = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(" ");
