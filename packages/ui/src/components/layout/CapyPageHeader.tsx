import type { ReactNode } from "react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import "./CapyPageHeader.css";

export type CapyPageHeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  /** Etiqueta/estado inline junto al título. */
  chip?: ReactNode;
  /** Se reduce a una barra compacta al scrollear. */
  collapseOnScroll?: boolean;
  /** `position: sticky; top: 0`. */
  sticky?: boolean;
  /** Contenedor con scroll (default: viewport). */
  scrollRoot?: Element | null;
  className?: string;
};

/** Cabecera de página que colapsa a barra sticky compacta al hacer scroll. */
export function CapyPageHeader({
  title,
  subtitle,
  meta,
  actions,
  chip,
  collapseOnScroll = true,
  sticky = true,
  scrollRoot = null,
  className
}: CapyPageHeaderProps) {
  const { collapsed, sentinelRef } = useScrollCollapse({ root: scrollRoot });
  const classes = [
    "capy-pageheader",
    sticky && "capy-pageheader--sticky",
    collapseOnScroll && collapsed && "capy-pageheader--collapsed",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div ref={sentinelRef} className="capy-pageheader__sentinel" aria-hidden />
      <header className={classes}>
        <div className="capy-pageheader__main">
          <div className="capy-pageheader__titlerow">
            <h1 className="capy-pageheader__title">{title}</h1>
            {chip}
          </div>
          {subtitle && <div className="capy-pageheader__subtitle">{subtitle}</div>}
          {meta && <div className="capy-pageheader__meta">{meta}</div>}
        </div>
        {actions && <div className="capy-pageheader__actions">{actions}</div>}
      </header>
    </>
  );
}
