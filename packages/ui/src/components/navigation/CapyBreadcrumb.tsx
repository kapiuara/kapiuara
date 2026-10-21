import "./navigation.css";
import { Fragment, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { breadcrumbKinds } from "./breadcrumbLogic";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";

export type CapyBreadcrumbItem = { label: ReactNode; onClick?: () => void };

export type CapyBreadcrumbLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_BREADCRUMB_LABELS: CapyBreadcrumbLabels = { navigation: "Ubicación" };

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<nav>`. */
export type CapyBreadcrumbProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Niveles de la ruta, del más general al actual (el último es la página actual). */
  items: CapyBreadcrumbItem[];
  /**
   * Nombre accesible del `<nav>`.
   * @deprecated Usá `aria-label` (nativo) o `labels.navigation`. Si viene, gana sobre ambos.
   */
  ariaLabel?: string;
  /** Textos fijos (clave `breadcrumb`). `aria-label` gana sobre `navigation`. */
  labels?: Partial<CapyBreadcrumbLabels>;
  /** Ref al `<nav>`. */
  ref?: Ref<HTMLElement>;
};

/** Migas de pan de Suave: `Inicio · Personas · Ana Pérez`. El último ítem es la ubicación actual. */
export function CapyBreadcrumb({
  items,
  ariaLabel,
  "aria-label": ariaLabelAttr,
  labels,
  className,
  ref,
  ...rest
}: CapyBreadcrumbProps) {
  const tx = useLabels("breadcrumb", DEFAULT_BREADCRUMB_LABELS, labels);
  const kinds = breadcrumbKinds(items);
  return (
    <nav
      {...rest}
      ref={ref}
      className={joinClasses("capy-breadcrumb", className)}
      aria-label={ariaLabel ?? ariaLabelAttr ?? tx.navigation}
    >
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          {kinds[i] === "link" ? (
            <button type="button" className="capy-link" onClick={it.onClick}>
              {it.label}
            </button>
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
