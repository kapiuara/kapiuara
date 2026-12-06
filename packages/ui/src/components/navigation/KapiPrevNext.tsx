import type { HTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { renderSlot, type KapiRender } from "../renderSlot";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { PREV_NEXT_SLOTS } from "./prevNextSlots";
import "./KapiPrevNext.css";

/** Textos de `KapiPrevNext`. */
export type KapiPrevNextLabels = {
  /** Nombre accesible de la región de navegación (`<nav aria-label>`). */
  region: string;
  /** Rótulo del enlace a la página anterior. */
  prev: string;
  /** Rótulo del enlace a la página siguiente. */
  next: string;
};

export const DEFAULT_PREV_NEXT_LABELS: KapiPrevNextLabels = {
  region: "Páginas vecinas",
  prev: "Anterior",
  next: "Siguiente"
};

/** Una página vecina de `KapiPrevNext`. */
export type KapiPrevNextLink = {
  /** Título de la página vecina. */
  title: ReactNode;
  /** Destino nativo (`<a href>`). Para navegar con el router, `render`. */
  href?: string | undefined;
  /** El `<Link>` de tu router (`render={<Link to="/guia" />}`); gana sobre `href`. */
  render?: KapiRender | undefined;
  /** Click en el enlace (se encadena con el de `render`, primero el tuyo). */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
};

/** Partes de `KapiPrevNext` que acepta `classNames`. */
export type KapiPrevNextClassNames = KapiClassNames<"prevNext">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`. */
export type KapiPrevNextProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Página anterior. Sin ella, la siguiente igual queda en la columna de la derecha. */
  prev?: KapiPrevNextLink | undefined;
  /** Página siguiente. */
  next?: KapiPrevNextLink | undefined;
  /** Textos fijos (clave `prevNext`). */
  labels?: KapiLabelsOverride<KapiPrevNextLabels> | undefined;
  /** Clases por parte: `classNames={{ title: "mi-titulo" }}`. Se suman a las propias. */
  classNames?: KapiPrevNextClassNames | undefined;
  /** Ref al `<nav>`. */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * Anterior / siguiente al pie de un documento: dos enlaces con un rótulo y el título de la página
 * vecina, el anterior a la izquierda y el siguiente a la derecha (en RTL, al revés). Sin ninguno de
 * los dos no dibuja nada. No se imprime.
 *
 * ```tsx
 * <KapiPrevNext prev={{ title: "Alta de usuarios", render: <Link to="/alta" /> }} next={{ title: "Bajas", href: "/bajas" }} />
 * ```
 */
export function KapiPrevNext({ prev, next, labels, classNames, className, ref, ...rest }: KapiPrevNextProps) {
  const tx = useLabels("prevNext", DEFAULT_PREV_NEXT_LABELS, labels);
  if (prev === undefined && next === undefined) return null;

  const enlace = (link: KapiPrevNextLink, side: "prev" | "next") => {
    const flecha =
      side === "prev" ? (
        <ArrowLeft className="kapi-flip-rtl" size={14} aria-hidden />
      ) : (
        <ArrowRight className="kapi-flip-rtl" size={14} aria-hidden />
      );
    return renderSlot(
      link.render,
      {
        ...slot(PREV_NEXT_SLOTS, "link", classNames, side === "next" && "kapi-prevnext__link--next"),
        ...(link.render === undefined && link.href !== undefined ? { href: link.href } : {}),
        ...(link.onClick ? { onClick: link.onClick } : {})
      },
      {
        children: (
          <>
            <span {...slot(PREV_NEXT_SLOTS, "caption", classNames)}>
              {side === "prev" ? flecha : null}
              {side === "prev" ? tx.prev : tx.next}
              {side === "next" ? flecha : null}
            </span>
            <span {...slot(PREV_NEXT_SLOTS, "title", classNames)}>{link.title}</span>
          </>
        )
      },
      (props) => <a {...props} />
    );
  };

  return (
    <nav aria-label={tx.region} {...rest} ref={ref} {...slot(PREV_NEXT_SLOTS, "root", classNames, className)}>
      {prev !== undefined ? enlace(prev, "prev") : null}
      {next !== undefined ? enlace(next, "next") : null}
    </nav>
  );
}
