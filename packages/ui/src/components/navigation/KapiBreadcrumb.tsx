import "./KapiBreadcrumb.css";
import { Fragment, type HTMLAttributes, type MouseEvent, type ReactNode, type Ref } from "react";
import { breadcrumbKinds } from "./breadcrumbLogic";
import { renderNavLink } from "./navLink";
import type { KapiRender } from "../renderSlot";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

/**
 * Un nivel de la ruta. Con `render`, `href` o `onClick` es un enlace; sin ninguno, texto. El último nivel es
 * siempre la ubicación actual y nunca es un enlace.
 */
export type KapiBreadcrumbItem = {
  /** Texto del nivel. */
  label: ReactNode;
  /** Se llama al activar el nivel. Con `render` corre DESPUÉS del `onClick` del elemento que pasaste. */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Destino como `<a>` nativo: navega con carga COMPLETA de página. Para navegar sin recargar, usa `render`. Con `render` se ignora. */
  href?: string | undefined;
  /**
   * El elemento que dibuja el nivel: el `<Link>` de tu router. Las clases se unen, los estilos se funden y los
   * handlers corren los dos (primero el tuyo). La librería no le pone `href`.
   *
   *   { label: "Inicio", render: <Link to="/" /> }
   */
  render?: KapiRender | undefined;
};

export type KapiBreadcrumbLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_BREADCRUMB_LABELS: KapiBreadcrumbLabels = { navigation: "Ubicación" };

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<nav>`. */
export type KapiBreadcrumbProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Niveles de la ruta, del más general al actual (el último es la página actual). */
  items: readonly KapiBreadcrumbItem[];
  /** Textos fijos (clave `breadcrumb`). `aria-label` gana sobre `navigation`. */
  labels?: KapiLabelsOverride<KapiBreadcrumbLabels> | undefined;
  /** Ref al `<nav>`. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Migas de contexto, no de acción: los enlaces van en el gris del texto secundario (toman el color
   * de enlace recién al pasar por encima) y la página actual en tinta, sin el color primario. Para
   * encima del título de un documento, donde el título ya dice dónde estás.
   */
  muted?: boolean | undefined;
};

/** Migas de pan: `Inicio · Personas · Ana Pérez`. El último ítem es la ubicación actual. */
export function KapiBreadcrumb({
  items,
  "aria-label": ariaLabelAttr,
  labels,
  muted = false,
  className,
  ref,
  ...rest
}: KapiBreadcrumbProps) {
  const tx = useLabels("breadcrumb", DEFAULT_BREADCRUMB_LABELS, labels);
  const kinds = breadcrumbKinds(items);
  return (
    <nav
      {...rest}
      ref={ref}
      className={joinClasses("kapi-breadcrumb", muted && "kapi-breadcrumb--muted", className)}
      aria-label={ariaLabelAttr ?? tx.navigation}
    >
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          {kinds[i] === "link" ? (
            it.render !== undefined || it.href !== undefined ? (
              renderNavLink({
                render: it.render,
                href: it.href,
                className: "kapi-link",
                onClick: it.onClick,
                children: it.label
              })
            ) : (
              <button type="button" className="kapi-link" onClick={it.onClick}>
                {it.label}
              </button>
            )
          ) : kinds[i] === "current" ? (
            <b aria-current="page">{it.label}</b>
          ) : (
            <span>{it.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
