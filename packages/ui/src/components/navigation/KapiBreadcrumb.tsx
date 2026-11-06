import "./navigation.css";
import { Fragment, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { breadcrumbKinds } from "./breadcrumbLogic";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiBreadcrumbItem = { label: ReactNode; onClick?: (() => void) | undefined };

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
};

/** Migas de pan: `Inicio · Personas · Ana Pérez`. El último ítem es la ubicación actual. */
export function KapiBreadcrumb({
  items,
  "aria-label": ariaLabelAttr,
  labels,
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
      className={joinClasses("kapi-breadcrumb", className)}
      aria-label={ariaLabelAttr ?? tx.navigation}
    >
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          {kinds[i] === "link" ? (
            <button type="button" className="kapi-link" onClick={it.onClick}>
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
