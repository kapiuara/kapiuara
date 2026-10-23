import type { HTMLAttributes, ReactNode } from "react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import "./KapiuaraPageHeader.css";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<header>` (no al centinela de scroll). */
export type KapiuaraPageHeaderProps = Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
  /** Título de la página (`<h1>`). */
  title: ReactNode;
  /** Texto secundario bajo el título. */
  subtitle?: ReactNode;
  /** Datos breves bajo el subtítulo (fecha, responsable, contadores…). */
  meta?: ReactNode;
  /** Acciones a la derecha (botones principales de la página). */
  actions?: ReactNode;
  /** Etiqueta/estado inline junto al título. */
  chip?: ReactNode;
  /** Se reduce a una barra compacta al scrollear. */
  collapseOnScroll?: boolean;
  /** `position: sticky; top: 0`. */
  sticky?: boolean;
  /** Contenedor con scroll (default: viewport). */
  scrollRoot?: Element | null;
  /**
   * Se adapta al ancho de su contenedor (container queries, `container: kapiuara-pageheader`): bajo
   * 560px las acciones pasan debajo del título y el título se achica. Default `true`.
   */
  responsive?: boolean;
};

/** Cabecera de página que colapsa a barra sticky compacta al hacer scroll. */
export function KapiuaraPageHeader({
  title,
  subtitle,
  meta,
  actions,
  chip,
  collapseOnScroll = true,
  sticky = true,
  scrollRoot = null,
  responsive = true,
  className,
  ...rest
}: KapiuaraPageHeaderProps) {
  const { collapsed, sentinelRef } = useScrollCollapse({ root: scrollRoot });
  const classes = [
    "kapiuara-pageheader",
    sticky && "kapiuara-pageheader--sticky",
    responsive && "kapiuara-pageheader--cq",
    collapseOnScroll && collapsed && "kapiuara-pageheader--collapsed",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div ref={sentinelRef} className="kapiuara-pageheader__sentinel" aria-hidden />
      <header {...rest} className={classes}>
        <div className="kapiuara-pageheader__main">
          <div className="kapiuara-pageheader__titlerow">
            <h1 className="kapiuara-pageheader__title">{title}</h1>
            {chip}
          </div>
          {subtitle && <div className="kapiuara-pageheader__subtitle">{subtitle}</div>}
          {meta && <div className="kapiuara-pageheader__meta">{meta}</div>}
        </div>
        {actions && <div className="kapiuara-pageheader__actions">{actions}</div>}
      </header>
    </>
  );
}
