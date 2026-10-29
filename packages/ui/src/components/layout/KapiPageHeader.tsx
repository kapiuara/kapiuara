import { useLayoutEffect, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { maxTransitionMs } from "../overlays/dialogUtils";
import { pageHeaderBox } from "./pageHeaderLogic";
import type { KapiPageHeaderBox, KapiPageHeaderHeights } from "./pageHeaderLogic";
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

const COLLAPSED_CLASS = "kapi-pageheader--collapsed";
const ANIMATING_CLASS = "kapi-pageheader--animating";
/** Margen sobre la duración leída del CSS, por si el `transitionend` no llega. */
const SAFETY_MARGIN_MS = 80;

/**
 * Mide los dos altos naturales alternando la clase de colapso, sin transición y sin alto
 * impuesto, y deja todo como estaba (clase, alto inline, transición). Es un reflow forzado: por
 * eso corre sólo al montar y cuando cambia el ancho o el contenido, nunca por frame.
 */
const measureHeights = (header: HTMLElement, isCollapsed: boolean): KapiPageHeaderHeights => {
  const prevTransition = header.style.transition;
  const prevHeight = header.style.height;
  header.style.transition = "none";
  header.style.height = "";
  header.classList.toggle(COLLAPSED_CLASS, false);
  const expanded = header.getBoundingClientRect().height;
  header.classList.toggle(COLLAPSED_CLASS, true);
  const collapsed = header.getBoundingClientRect().height;
  header.classList.toggle(COLLAPSED_CLASS, isCollapsed);
  header.style.height = prevHeight;
  // Vacía el cambio de clase y de alto antes de devolver la transición: si no, al restaurarla
  // arrancaría una transición espuria hacia el estado restaurado.
  header.getBoundingClientRect();
  header.style.transition = prevTransition;
  return { expanded, collapsed };
};

/**
 * Escribe el alto y la reserva. Con `animate === false` lo hace sin transición (primer layout,
 * cambios de ancho o de contenido); con `true` deja que `height` y `margin-bottom` animen juntos.
 */
const applyBox = (header: HTMLElement, box: KapiPageHeaderBox, animate: boolean) => {
  const write = () => {
    if (box.height === null) header.style.removeProperty("height");
    else header.style.height = `${box.height}px`;
    // Variable propia en vez de `style.marginBottom`: así no pisa un `marginBottom` que venga del
    // consumidor por la prop `style`, que React sí vuelve a escribir en cada render.
    header.style.setProperty("--kapi-pageheader-reserve", `${box.reserve}px`);
  };
  if (animate) {
    write();
    return;
  }
  header.style.transition = "none";
  write();
  header.getBoundingClientRect();
  header.style.transition = "";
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
  const heightsRef = useRef<KapiPageHeaderHeights>({ expanded: 0, collapsed: 0 });
  const isCollapsedRef = useRef(isCollapsed);
  isCollapsedRef.current = isCollapsed;
  // El primer layout se aplica sin transición (mismo patrón `is-ready` del indicador deslizante).
  const readyRef = useRef(false);

  // Efecto A · medición. Mide los dos altos naturales y aplica el estado actual sin animar. Va en
  // `useLayoutEffect` y escribe directo al DOM para que todo caiga en el MISMO frame que el cambio.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const remeasure = () => {
      heightsRef.current = measureHeights(header, isCollapsedRef.current);
      applyBox(header, pageHeaderBox(heightsRef.current, isCollapsedRef.current), false);
    };
    remeasure();
    // El alto natural cambia con el ancho (container query): hay que volver a medir. Sólo se
    // reacciona a cambios de ANCHO de border-box: `padding` transiciona, así que el de content-box
    // cambiaría en cada frame de la animación y el guard no filtraría nada.
    if (typeof ResizeObserver === "undefined") return undefined;
    let lastWidth = header.getBoundingClientRect().width;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      if (width === lastWidth) return;
      lastWidth = width;
      remeasure();
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [title, subtitle, meta, actions, chip, collapseOnScroll, responsive]);

  // Efecto B · estado. Anima el alto y la reserva con la misma curva y duración (ver el CSS):
  // la suma es siempre el alto expandido. Con movimiento reducido el gate CSS apaga la transición
  // con `!important`, así que ambos saltan a su valor final en el mismo frame y la suma sigue
  // siendo la misma: queda idéntico al comportamiento sin animación.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const { expanded } = heightsRef.current;
    const box = pageHeaderBox(heightsRef.current, isCollapsed);
    const animate = readyRef.current && !prefersReducedMotion(header);
    readyRef.current = true;
    const rest = () => {
      header.classList.remove(ANIMATING_CLASS);
      // En reposo y expandido vuelve a `auto`: así un cambio de contenido no queda recortado por
      // un alto viejo.
      if (!isCollapsed) header.style.removeProperty("height");
    };
    if (!animate) {
      applyBox(header, box, false);
      return undefined;
    }
    // Una transición no arranca desde `auto`: sin fijar antes el alto en px, el primer colapso
    // saltaría igual.
    if (header.style.height === "" && expanded > 0) {
      header.style.height = `${expanded}px`;
      header.getBoundingClientRect();
    }
    header.classList.add(ANIMATING_CLASS);
    applyBox(header, box, true);
    const onEnd = (event: TransitionEvent) => {
      if (event.target !== header || event.propertyName !== "height") return;
      rest();
    };
    header.addEventListener("transitionend", onEnd);
    const style = getComputedStyle(header);
    // Red de seguridad: si no hay transición real (o el evento no llega) la clase no queda pegada.
    const timer = window.setTimeout(
      rest,
      maxTransitionMs(style.transitionDuration, style.transitionDelay) + SAFETY_MARGIN_MS
    );
    return () => {
      header.removeEventListener("transitionend", onEnd);
      window.clearTimeout(timer);
    };
  }, [isCollapsed]);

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
