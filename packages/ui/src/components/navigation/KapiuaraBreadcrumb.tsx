import "./navigation.css";
import { Fragment, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { breadcrumbKinds } from "./breadcrumbLogic";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraBreadcrumbItem = { label: ReactNode; onClick?: () => void };

export type KapiuaraBreadcrumbLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_BREADCRUMB_LABELS: KapiuaraBreadcrumbLabels = { navigation: "Ubicación" };

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<nav>`. */
export type KapiuaraBreadcrumbProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Niveles de la ruta, del más general al actual (el último es la página actual). */
  items: KapiuaraBreadcrumbItem[];
  /** Textos fijos (clave `breadcrumb`). `aria-label` gana sobre `navigation`. */
  labels?: KapiuaraLabelsOverride<KapiuaraBreadcrumbLabels> | undefined;
  /** Ref al `<nav>`. */
  ref?: Ref<HTMLElement>;
};

/** Migas de pan de Suave: `Inicio · Personas · Ana Pérez`. El último ítem es la ubicación actual. */
export function KapiuaraBreadcrumb({
  items,
  "aria-label": ariaLabelAttr,
  labels,
  className,
  ref,
  ...rest
}: KapiuaraBreadcrumbProps) {
  const tx = useLabels("breadcrumb", DEFAULT_BREADCRUMB_LABELS, labels);
  const kinds = breadcrumbKinds(items);
  return (
    <nav
      {...rest}
      ref={ref}
      className={joinClasses("kapiuara-breadcrumb", className)}
      aria-label={ariaLabelAttr ?? tx.navigation}
    >
      {items.map((it, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          {kinds[i] === "link" ? (
            <button type="button" className="kapiuara-link" onClick={it.onClick}>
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
