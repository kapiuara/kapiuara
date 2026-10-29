import { useLayoutEffect, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import { pageHeaderSpacerHeight } from "./pageHeaderLogic";
import "./KapiPageHeader.css";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<header>` (no al centinela de scroll). */
export type KapiPageHeaderProps = Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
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
   * Se adapta al ancho de su contenedor (container queries, `container: kapi-pageheader`): bajo
   * 560px las acciones pasan debajo del título y el título se achica. Default `true`.
   */
  responsive?: boolean;
};

/** Cabecera de página que colapsa a barra sticky compacta al hacer scroll. */
export function KapiPageHeader({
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
}: KapiPageHeaderProps) {
  const { collapsed, sentinelRef } = useScrollCollapse({ root: scrollRoot });
  const isCollapsed = collapseOnScroll && collapsed;
  const headerRef = useRef<HTMLElement | null>(null);
  // Alto del header expandido: se guarda mientras está expandido, porque ya colapsado no se puede medir.
  const expandedRef = useRef(0);

  // Reserva el alto que el header pierde al colapsar. Va en `useLayoutEffect` (y escribe directo
  // al DOM) para aplicarse en el MISMO frame que el cambio de clase: con `useEffect` o un
  // observer llega un frame tarde y en ese hueco el navegador ya recortó el scroll.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const apply = () => {
      // El margen reservado no cuenta como parte del alto del header, así que medirlo acá es seguro.
      const current = header.getBoundingClientRect().height;
      if (!isCollapsed) expandedRef.current = current;
      const reserved = isCollapsed ? pageHeaderSpacerHeight(expandedRef.current, current) : 0;
      // Variable propia en vez de `style.marginBottom`: así no pisa un `marginBottom` que venga del
      // consumidor por la prop `style`, que React sí vuelve a escribir en cada render.
      header.style.setProperty("--kapi-pageheader-reserve", `${reserved}px`);
    };
    apply();
    // El alto expandido cambia con el ancho (container query): hay que seguirlo.
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(apply);
    observer.observe(header);
    return () => observer.disconnect();
  }, [isCollapsed, collapseOnScroll, title, subtitle, meta, actions, chip]);

  const classes = [
    "kapi-pageheader",
    sticky && "kapi-pageheader--sticky",
    responsive && "kapi-pageheader--cq",
    isCollapsed && "kapi-pageheader--collapsed",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div ref={sentinelRef} className="kapi-pageheader__sentinel" aria-hidden />
      <header {...rest} ref={headerRef} className={classes}>
        <div className="kapi-pageheader__main">
          <div className="kapi-pageheader__titlerow">
            <h1 className="kapi-pageheader__title">{title}</h1>
            {chip}
          </div>
          {subtitle && <div className="kapi-pageheader__subtitle">{subtitle}</div>}
          {meta && <div className="kapi-pageheader__meta">{meta}</div>}
        </div>
        {actions && <div className="kapi-pageheader__actions">{actions}</div>}
      </header>
    </>
  );
}
