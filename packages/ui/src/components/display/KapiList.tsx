import type { HTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiList.css";

/** Elemento de `KapiList`: lista sin orden o numerada (sin números visibles: los lee el lector de pantalla). */
export type KapiListElement = "ul" | "ol";

/** Atributos nativos (`id`, `style`, `aria-*`…) van a la lista. Los hijos son `<li>`. */
export type KapiListProps = HTMLAttributes<HTMLUListElement | HTMLOListElement> & {
  /** Ref a la lista. */
  ref?: Ref<HTMLUListElement & HTMLOListElement> | undefined;
  /**
   * Elemento que se dibuja.
   * @default "ul"
   */
  as?: KapiListElement | undefined;
  /** Filas con relleno vertical y una línea `--kapi-border` entre ellas. */
  divided?: boolean | undefined;
};

/** Lista simple sin viñetas ni relleno; con `divided`, filas separadas por una línea. */
export function KapiList({ as = "ul", divided = false, className, children, ref, ...rest }: KapiListProps) {
  const Tag = as;
  return (
    <Tag {...rest} ref={ref} className={joinClasses("kapi-list", divided && "kapi-list--divided", className)}>
      {children}
    </Tag>
  );
}
