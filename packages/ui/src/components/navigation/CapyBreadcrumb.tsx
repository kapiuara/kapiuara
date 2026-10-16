import "./navigation.css";
import { Fragment, type ReactNode } from "react";
import { breadcrumbKinds } from "./breadcrumbLogic";

export type CapyBreadcrumbItem = { label: ReactNode; onClick?: () => void };

export type CapyBreadcrumbProps = {
  items: CapyBreadcrumbItem[];
  ariaLabel?: string;
  className?: string;
};

/** Migas de pan de Suave: `Inicio · Personas · Ana Pérez`. El último ítem es la ubicación actual. */
export function CapyBreadcrumb({ items, ariaLabel = "Ubicación", className }: CapyBreadcrumbProps) {
  const kinds = breadcrumbKinds(items);
  return (
    <nav className={["capy-breadcrumb", className].filter(Boolean).join(" ")} aria-label={ariaLabel}>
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

export default CapyBreadcrumb;
