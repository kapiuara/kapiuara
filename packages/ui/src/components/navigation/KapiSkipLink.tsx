import type { AnchorHTMLAttributes, MouseEvent, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { rootNodeOf } from "../../hooks/ownerDocument";
import "./KapiSkipLink.css";

/** Textos de `KapiSkipLink`. */
export type KapiSkipLinkLabels = {
  /** Texto del enlace (también su nombre accesible). */
  label: string;
};

export const DEFAULT_SKIP_LINK_LABELS: KapiSkipLinkLabels = {
  label: "Saltar al contenido"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<a>`; `href` lo arma el componente. */
export type KapiSkipLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> & {
  /** Ref al `<a>`. */
  ref?: Ref<HTMLAnchorElement> | undefined;
  /**
   * `id` del destino, sin `#`. Sin esto salta al primer `<main>` del documento, que es el que
   * dibujan `KapiAppFrame` y `KapiAuthLayout`: con un solo marco por pantalla no hace falta
   * nombrarlo. Con `target`, el `href` queda como `#<target>` y sirve también sin JavaScript.
   */
  target?: string | undefined;
  /** Textos propios (`label`); pisan a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiSkipLinkLabels> | undefined;
};

/** Enfocable sin `tabindex` propio: con `tabIndex` < 0 y sin atributo, `focus()` no hace nada. */
const ensureFocusable = (el: HTMLElement) => {
  if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
};

/**
 * Enlace «Saltar al contenido»: invisible hasta que recibe foco, y entonces aparece arriba a la
 * izquierda. Va PRIMERO en el orden de tabulación (en `KapiAppFrame`, en su prop `before`), así
 * quien navega con teclado no recorre toda la cabecera y la navegación en cada página.
 *
 * No navega por hash: con un router eso ensuciaría la URL (`/#contenido`) o dispararía una
 * navegación. Mueve el foco al destino a mano (le pone `tabindex="-1"` si no era enfocable, para
 * que `focus()` funcione) y lo deja a la vista. Si el destino no existe, deja actuar al enlace.
 *
 * Escondido es transparente y sin sombra. Variables CSS para cambiarlo sin pisar selectores:
 * `--kapi-skiplink-bg` (default `--kapi-primary`), `--kapi-skiplink-fg` (`--kapi-primary-fg`),
 * `--kapi-skiplink-radius` (`--kapi-radius-ctl-sm`) y `--kapi-skiplink-shadow`
 * (`--kapi-shadow-menu`, sólo con foco).
 *
 * ```tsx
 * <KapiAppFrame before={<KapiSkipLink />} header={<MiCabecera />}>…</KapiAppFrame>
 * ```
 */
export function KapiSkipLink({ ref, target, labels, className, onClick, ...rest }: KapiSkipLinkProps) {
  const tx = useLabels("skipLink", DEFAULT_SKIP_LINK_LABELS, labels);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const root = rootNodeOf(event.currentTarget);
    if (!root) return;
    const destino =
      target === undefined
        ? root.querySelector<HTMLElement>("main")
        : (root.getElementById(target) as HTMLElement | null);
    if (!destino) return;
    event.preventDefault();
    ensureFocusable(destino);
    destino.focus();
    destino.scrollIntoView?.({ block: "start" });
  };

  return (
    <a
      {...rest}
      ref={ref}
      href={target === undefined ? "#" : `#${target}`}
      className={joinClasses("kapi-skiplink", className)}
      onClick={handleClick}
    >
      {tx.label}
    </a>
  );
}
