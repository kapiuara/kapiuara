import { useLayoutEffect, useRef, type Ref } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { maxTransitionMs } from "../overlays/dialogUtils";
import { pageHeaderBox } from "./pageHeaderLogic";
import { useReopenHost } from "./reopenBus";
import { ReopenBusButton } from "./reopenBusButton";
import { REOPEN_PRIORITY } from "./reopenBusLogic";
import type { KapiPageHeaderBox, KapiPageHeaderHeights } from "./pageHeaderLogic";
import "./KapiPageHeader.css";
import "../navigation/navigation.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { computedStyleOf, docOf } from "../../hooks/ownerDocument";
import { KapiBreadcrumb, type KapiBreadcrumbItem } from "../navigation/KapiBreadcrumb";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { PAGEHEADER_SLOTS } from "./pageHeaderSlots";
import { gapValue, type KapiGap } from "./layoutPrimitives";

/** Partes de `KapiPageHeader` que acepta `classNames`: `root`, `reopen`, `main`, `breadcrumb`, `titleRow`, `title`, `subtitle`, `meta` y `actions`. */
export type KapiPageHeaderClassNames = KapiClassNames<"pageheader">;

/**
 * Forma de la cabecera: `"default"` es la barra de página de siempre; `"hero"` es la banda de
 * marca a todo el ancho (portadas: inicio, mis aplicaciones, perfil).
 */
export type KapiPageHeaderVariant = "default" | "hero";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<header>` (no al centinela de scroll). */
export type KapiPageHeaderProps = Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
  /** Ref al `<header>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Clases por parte: `classNames={{ title: "mi-titulo", actions: "mis-acciones" }}`. Se suman a las
   * propias. `root` es el `<header>` (lo mismo que `className`). Cada parte además lleva
   * `data-slot="pageheader-<parte>"`.
   */
  classNames?: KapiPageHeaderClassNames | undefined;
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
  /**
   * Migas de pan arriba del título, dibujadas con `KapiBreadcrumb` (el último ítem es la página
   * actual). Vacío u omitido: no se dibuja nada. Se ocultan con la cabecera colapsada.
   */
  breadcrumbs?: readonly KapiBreadcrumbItem[] | undefined;
  /**
   * `"hero"`: banda de marca a todo el ancho. El fondo es un degradé del color primario (sigue a
   * `brandTheme` y al tema oscuro solo) y la tinta es `--kapi-primary-fg`; los dos se pisan con
   * las variables `--kapi-pageheader-hero-bg` y `--kapi-pageheader-hero-fg`. El resto de la banda
   * también se cambia con variables, sin pisar selectores: `--kapi-pageheader-hero-radius`
   * (esquinas de abajo, default `0px`), `--kapi-pageheader-hero-pt` y `--kapi-pageheader-hero-pb`
   * (relleno arriba y abajo, default `--kapi-space-18` y `--kapi-space-14`). Dentro de
   * `KapiAppFrame` se come el relleno del contenido para llegar de borde a borde. Con `"hero"`,
   * `sticky` y `collapseOnScroll` pasan a `false` por defecto: una portada no se pega ni se achica.
   * @default "default"
   */
  variant?: KapiPageHeaderVariant | undefined;
  /**
   * Sólo con `variant="hero"`: ancho de la columna donde se alinea el contenido (título y
   * acciones) dentro de la banda, que sigue de borde a borde. Número = px, string = largo CSS CON
   * unidad. Usá el mismo ancho que la columna de la página para que título y contenido alineen.
   */
  maxWidth?: KapiGap | undefined;
  /**
   * Sólo con `variant="hero"`: el contenido que sigue sube y se monta sobre el borde inferior de
   * la banda (tarjetas que «flotan» sobre la marca). Cuánto sube lo da
   * `--kapi-pageheader-overlap` (default `var(--kapi-space-18)`). Pide que la banda no sea
   * `sticky`.
   */
  overlap?: boolean | undefined;
  /**
   * Sólo con `variant="hero"`: la banda se sale de su columna y va de borde a borde del contenido
   * de `KapiAppFrame`, aunque la pongas dentro de una columna centrada más angosta. El título y las
   * acciones quedan alineados a esa columna (o a `maxWidth`, si es más angosto). El ancho lo publica
   * el marco en `--kapi-frame-content-w`; fuera de un marco, o con otro contenedor, pon
   * `--kapi-pageheader-bleed-w` (p. ej. `100cqw` si el que scrollea es un contenedor de tamaño).
   * Supone la columna centrada en el contenido y la banda arriba de todo: sube lo que mide el
   * relleno del marco; si la columna trae relleno propio, `--kapi-pageheader-bleed-top` dice cuánto
   * subir en total.
   */
  bleed?: boolean | undefined;
  /**
   * Se reduce a una barra compacta al scrollear.
   * @default true (false con `variant="hero"`)
   */
  collapseOnScroll?: boolean | undefined;
  /**
   * `position: sticky; top: 0`.
   * @default true (false con `variant="hero"`)
   */
  sticky?: boolean | undefined;
  /** Contenedor con scroll (default: viewport). */
  scrollRoot?: Element | null | undefined;
  /**
   * Se adapta al ancho de su contenedor (container queries, `container: kapi-pageheader`): bajo
   * 560px las acciones pasan debajo del título y el título se achica. Default `true`.
   */
  responsive?: boolean | undefined;
};

const COLLAPSED_CLASS = "kapi-pageheader--collapsed";
const ANIMATING_CLASS = "kapi-pageheader--animating";
const MEASURING_CLASS = "kapi-pageheader--measuring";
/** Margen sobre la duración leída del CSS, por si el `transitionend` no llega. */
const SAFETY_MARGIN_MS = 80;

/**
 * Mide los dos altos naturales alternando la clase de colapso, sin transición y sin alto
 * impuesto, y deja todo como estaba (clase, alto inline, transición). Es un reflow forzado: por
 * eso corre sólo al montar y cuando cambia el ancho o el contenido, nunca por frame.
 */
const measureHeights = (header: HTMLElement, isCollapsed: boolean): KapiPageHeaderHeights => {
  const prevHeight = header.style.height;
  // La clase apaga la transición del header Y la de sus hijos (ver el CSS): el `font-size` del
  // título transiciona en el `<h1>`, y sin esto el alto colapsado se mide con el título grande.
  header.classList.add(MEASURING_CLASS);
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
  header.classList.remove(MEASURING_CLASS);
  return { expanded, collapsed };
};

/**
 * Caja en reposo. Colapsado conserva el alto medido; expandido vuelve a `auto`, porque un alto
 * fijado en px recortaría un cambio de contenido que nadie volvió a medir.
 */
const settledBox = (heights: KapiPageHeaderHeights, isCollapsed: boolean): KapiPageHeaderBox => {
  const box = pageHeaderBox(heights, isCollapsed);
  return isCollapsed ? box : { height: null, reserve: box.reserve };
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
  breadcrumbs,
  variant = "default",
  maxWidth,
  overlap = false,
  bleed = false,
  collapseOnScroll: collapseOnScrollProp,
  sticky: stickyProp,
  scrollRoot = null,
  responsive = true,
  className,
  classNames,
  style,
  ref,
  ...rest
}: KapiPageHeaderProps) {
  const hero = variant === "hero";
  const collapseOnScroll = collapseOnScrollProp ?? !hero;
  const sticky = stickyProp ?? !hero;
  const columna = hero ? gapValue(maxWidth) : undefined;
  const { collapsed, sentinelRef } = useScrollCollapse({ root: scrollRoot });
  const isCollapsed = collapseOnScroll && collapsed;
  const headerRef = useRef<HTMLElement | null>(null);
  const headerRefs = useMergedRefs(headerRef, ref);
  const heightsRef = useRef<KapiPageHeaderHeights>({ expanded: 0, collapsed: 0 });
  const isCollapsedRef = useRef(isCollapsed);
  isCollapsedRef.current = isCollapsed;
  // El primer layout se aplica sin transición (mismo patrón `is-ready` del indicador deslizante).
  const readyRef = useRef(false);
  // Volver a medir en medio de una animación la cortaría: `measureHeights` apaga la transición y
  // `applyBox` salta al valor final. Un re-render del consumidor mientras el header anima es de lo
  // más común (scrollear suele cambiar estado), así que la medición se pospone.
  const animatingRef = useRef(false);

  // Efecto A · medición. Mide los dos altos naturales y aplica el estado actual sin animar. Va en
  // `useLayoutEffect` y escribe directo al DOM para que todo caiga en el MISMO frame que el cambio.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const remeasure = () => {
      if (animatingRef.current) return;
      heightsRef.current = measureHeights(header, isCollapsedRef.current);
      applyBox(header, settledBox(heightsRef.current, isCollapsedRef.current), false);
    };
    remeasure();
    // La primera medición cae antes de que termine de cargar la tipografía, así que mide con la de
    // respaldo: medido en Chromium, el header real terminaba 6px más alto que lo medido y el
    // documento crecía al expandir. El ancho no cambia cuando el navegador cambia la fuente, así
    // que el observer de abajo no lo ve: hay que esperar a las fuentes y volver a medir.
    let alive = true;
    void docOf(header)?.fonts?.ready.then(() => {
      if (alive) remeasure();
    });
    // El alto natural cambia con el ancho (container query): hay que volver a medir. Sólo se
    // reacciona a cambios de ANCHO de border-box: `padding` transiciona, así que el de content-box
    // cambiaría en cada frame de la animación y el guard no filtraría nada.
    if (typeof ResizeObserver === "undefined") {
      return () => {
        alive = false;
      };
    }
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
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [title, subtitle, meta, actions, chip, breadcrumbs, collapseOnScroll, responsive]);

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
      animatingRef.current = false;
      header.classList.remove(ANIMATING_CLASS);
      // En reposo y expandido vuelve a `auto`: así un cambio de contenido no queda recortado por
      // un alto viejo.
      if (!isCollapsed) header.style.removeProperty("height");
    };
    if (!animate) {
      applyBox(header, settledBox(heightsRef.current, isCollapsed), false);
      return undefined;
    }
    // Una transición no arranca desde `auto`: sin fijar antes el alto en px, el primer colapso
    // saltaría igual.
    if (header.style.height === "" && expanded > 0) {
      header.style.height = `${expanded}px`;
      header.getBoundingClientRect();
    }
    animatingRef.current = true;
    header.classList.add(ANIMATING_CLASS);
    applyBox(header, box, true);
    const onEnd = (event: TransitionEvent) => {
      if (event.target !== header || event.propertyName !== "height") return;
      rest();
    };
    header.addEventListener("transitionend", onEnd);
    const style = computedStyleOf(header);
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
    hero && "kapi-pageheader--hero",
    hero && overlap && "kapi-pageheader--overlap",
    hero && bleed && "kapi-pageheader--bleed",
    responsive && "kapi-pageheader--cq",
    isCollapsed && "kapi-pageheader--collapsed",
    className
  ]
    .filter(Boolean)
    .join(" ");

  /* Se ofrece como anfitriona del botón de reabrir el panel aunque ahora mismo no haya nada que
     reabrir: el slot necesita saber si hay cabecera ANTES de decidir si dibuja el suyo flotando. */
  const reabrir = useReopenHost(REOPEN_PRIORITY.pageHeader);

  return (
    <>
      {/* Sin colapso no hace falta: y en una columna flex con `gap` el centinela de 1px es un ítem
          más, que suma un `gap` arriba de la cabecera y corre una banda con margen negativo. */}
      {collapseOnScroll && <div ref={sentinelRef} className="kapi-pageheader__sentinel" aria-hidden />}
      <header
        {...rest}
        ref={headerRefs}
        {...slot(PAGEHEADER_SLOTS, "root", classNames, classes)}
        style={
          columna === undefined ? style : ({ "--kapi-pageheader-max": columna, ...style } as typeof style)
        }
      >
        {/* Reabrir el panel contextual plegado, en celular. Va acá y no flotando sobre el
            contenido porque un elemento del flujo reserva su lugar: así no tapa texto nunca.
            Con `sticky` además queda a mano todo el scroll. El botón es del panel,
            no de la cabecera: lo publica `KapiContextSlot` por el bus de `reopenBus.ts`, que
            explica el porqué entero. */}
        {reabrir && (
          <ReopenBusButton
            info={reabrir}
            {...slot(PAGEHEADER_SLOTS, "reopen", classNames, "kapi-paneltoggle")}
          />
        )}
        <div {...slot(PAGEHEADER_SLOTS, "main", classNames)}>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <KapiBreadcrumb {...slot(PAGEHEADER_SLOTS, "breadcrumb", classNames)} items={breadcrumbs} />
          )}
          <div {...slot(PAGEHEADER_SLOTS, "titleRow", classNames)}>
            <h1 {...slot(PAGEHEADER_SLOTS, "title", classNames)}>{title}</h1>
            {chip}
          </div>
          {subtitle && <div {...slot(PAGEHEADER_SLOTS, "subtitle", classNames)}>{subtitle}</div>}
          {meta && <div {...slot(PAGEHEADER_SLOTS, "meta", classNames)}>{meta}</div>}
        </div>
        {actions && <div {...slot(PAGEHEADER_SLOTS, "actions", classNames)}>{actions}</div>}
      </header>
    </>
  );
}
