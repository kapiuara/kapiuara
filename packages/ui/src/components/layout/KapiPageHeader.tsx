import { useLayoutEffect, useRef, useState, type Ref } from "react";
import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useScrollCollapse } from "../../hooks/useScrollCollapse";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { maxTransitionMs } from "../overlays/dialogUtils";
import { pageHeaderActionsInView, pageHeaderBox } from "./pageHeaderLogic";
import { OverflowActions, flattenActions } from "../overlays/OverflowActions";
import type { KapiPageHeaderBox, KapiPageHeaderHeights } from "./pageHeaderLogic";
import { useStickyEdge } from "./useStickyEdge";
import "./KapiPageHeader.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { computedStyleOf, docOf } from "../../hooks/ownerDocument";
import { KapiBreadcrumb, type KapiBreadcrumbItem } from "../navigation/KapiBreadcrumb";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { PAGEHEADER_SLOTS } from "./pageHeaderSlots";
import { resolveContentWidth, type KapiContentWidth } from "./frameLogic";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiRender } from "../renderSlot";
import { useLabels } from "../locale/KapiLocaleProvider";
import { layoutSizeOf } from "../../hooks/layoutSize";

/** Textos de `KapiPageHeader`. */
export type KapiPageHeaderLabels = {
  /** Nombre accesible del botón de volver (`back`) cuando no trae `label`. */
  back: string;
  /** Nombre del botón ⋯ con las acciones que no entran en la fila. */
  moreActions: string;
};

export const DEFAULT_PAGE_HEADER_LABELS: KapiPageHeaderLabels = {
  back: "Volver",
  moreActions: "Más acciones"
};

/** Parte del ancho de la cabecera que se guarda para el título antes de dar lugar a las acciones. */
const TITLE_SHARE = 0.4;
/** Bajo este ancho la cabecera es angosta (el mismo corte que su container query). */
const NARROW_WIDTH = 560;
/** Ancho de teléfono: ahí la cabecera deja una sola acción a la vista, sin esperar a medir. */
export const PAGE_HEADER_PHONE_QUERY = "(max-width: 575px)";
/** Ancho del ⋯ mientras no se pudo medir. */
const MORE_ESTIMATE = 40;

/**
 * Acción de volver de `KapiPageHeader`: un botón sólo de ícono (flecha) al inicio, alineado con el
 * título. Con `onClick` es un `<button>`; con `href`, un `<a>` nativo (carga completa); con
 * `render`, el `<Link>` de tu router (gana sobre `href`).
 */
export type KapiPageHeaderBack = {
  /** Se llama al activar la acción (también con `href` o `render`, antes de navegar). */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Destino como `<a>` nativo: navega con carga COMPLETA. Para navegar sin recargar, usa `render`. */
  href?: string | undefined;
  /**
   * El elemento que dibuja la acción: el `<Link>` de tu router (`render: <Link to="/personas" />`).
   * Las clases se unen y los handlers corren los dos (primero el tuyo).
   */
  render?: KapiRender | undefined;
  /** Nombre accesible propio (`"Volver a actas"`); gana sobre `labels.back`. */
  label?: string | undefined;
};

/** Partes de `KapiPageHeader` que acepta `classNames`: `root`, `back`, `leading`, `main`, `breadcrumb`, `titleRow`, `title`, `subtitle`, `meta`, `actions`, `overflow` (el ⋯) y `overflowMenu`. */
export type KapiPageHeaderClassNames = KapiClassNames<"pageheader">;

/**
 * Forma de la cabecera: `"default"` es la barra de página de siempre; `"hero"` es la banda de
 * marca a todo el ancho (portadas: inicio, mis aplicaciones, perfil); `"plain"` es la misma
 * disposición sin la banda (sin fondo, borde ni relleno lateral), para una cabecera dentro de una
 * hoja o una tarjeta que ya pone su propio fondo.
 */
export type KapiPageHeaderVariant = "default" | "hero" | "plain";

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
  /**
   * Acción de volver, dibujada al inicio y alineada con el título: `{ onClick }`, `{ href }` o
   * `{ render: <Link to="…" /> }`. Su nombre accesible sale de `label`, si no de `labels.back`
   * («Volver»).
   */
  back?: KapiPageHeaderBack | undefined;
  /** Algo antes del título, después de `back` (un `KapiAvatar`, un ícono): queda centrado con el bloque del título. */
  leading?: ReactNode;
  /** Textos propios; ganan sobre `KapiLocaleProvider` (clave `pageHeader`). */
  labels?: Partial<KapiPageHeaderLabels> | undefined;
  /** Texto secundario bajo el título. */
  subtitle?: ReactNode;
  /** Datos breves bajo el subtítulo (fecha, responsable, contadores…). */
  meta?: ReactNode;
  /**
   * Acciones a la derecha (botones principales de la página). Van en una sola fila: las que no
   * entran pasan a un menú ⋯ desde el principio, así que la principal va AL FINAL. En una cabecera
   * angosta (teléfono) queda sólo la última y el ⋯. Cada acción va como un botón propio: la
   * cabecera ya junta en el ⋯ las que no entran. Un `KapiMenuButton` acá es un error de uso (un menú
   * dentro del ⋯): adentro del ⋯ sus ítems se dibujan sueltos, bajo su rótulo, y en desarrollo avisa.
   */
  actions?: ReactNode;
  /** Etiqueta/estado inline junto al título. */
  chip?: ReactNode;
  /**
   * Migas de pan arriba del título, dibujadas con `KapiBreadcrumb` (el último ítem es la página
   * actual). Vacío u omitido: no se dibuja nada. Se ocultan con la cabecera colapsada.
   */
  breadcrumbs?: readonly KapiBreadcrumbItem[] | undefined;
  /** Las migas en su forma de contexto (`KapiBreadcrumb muted`): enlaces en gris, actual en tinta. */
  mutedBreadcrumbs?: boolean | undefined;
  /**
   * `"hero"`: banda de marca a todo el ancho. El fondo es un degradé del color primario (sigue a
   * `brandTheme` y al tema oscuro solo) y la tinta es `--kapi-primary-fg`; los dos se pisan con
   * las variables `--kapi-pageheader-hero-bg` y `--kapi-pageheader-hero-fg`. El resto de la banda
   * también se cambia con variables, sin pisar selectores: `--kapi-pageheader-hero-radius`
   * (esquinas de abajo, default `0px`), `--kapi-pageheader-hero-pt` y `--kapi-pageheader-hero-pb`
   * (relleno arriba y abajo, default `--kapi-space-18` y `--kapi-space-14`). Dentro de
   * `KapiAppFrame` se come el relleno del contenido para llegar de borde a borde. Con `"hero"`,
   * `sticky` y `collapseOnScroll` pasan a `false` por defecto: una portada no se pega ni se achica.
   * `"plain"`: la misma disposición sin la banda (sin fondo, borde ni relleno lateral), para una
   * cabecera dentro de una hoja o tarjeta; también arranca sin `sticky` ni `collapseOnScroll`.
   * @default "default"
   */
  variant?: KapiPageHeaderVariant | undefined;
  /**
   * Sólo con `variant="hero"`: ancho de la columna donde se alinea el contenido (título y
   * acciones) dentro de la banda, que sigue de borde a borde. Un nombre de la escala de anchos
   * (`sm` … `xl`, `--kapi-width-*`), `full`, número = px o largo CSS CON unidad. Usá el mismo ancho
   * que la columna de la página (`contentWidth` de `KapiAppFrame`) para que título y contenido alineen.
   */
  maxWidth?: KapiContentWidth | undefined;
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
   * subir en total. El relleno de los costados nunca baja de `--kapi-pageheader-bleed-pad-min`
   * (`--kapi-space-8`): si tu columna tiene otro relleno lateral en el celular, ponlo igual para
   * que el título quede alineado con ella.
   */
  bleed?: boolean | undefined;
  /**
   * Se reduce a una barra compacta al scrollear.
   * @default true (false con `variant="hero"` o `"plain"`)
   */
  collapseOnScroll?: boolean | undefined;
  /**
   * `position: sticky; top: 0`.
   * @default true (false con `variant="hero"` o `"plain"`)
   */
  sticky?: boolean | undefined;
  /** Contenedor con scroll (default: viewport). */
  scrollRoot?: Element | null | undefined;
  /**
   * Se adapta al ancho de su contenedor (container queries, `container: kapi-pageheader`): bajo
   * 560px las acciones pasan arriba del título (al lado de `back`, si hay) y el título se achica. Default `true`.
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
  const expanded = layoutSizeOf(header).height;
  header.classList.toggle(COLLAPSED_CLASS, true);
  const collapsed = layoutSizeOf(header).height;
  header.classList.toggle(COLLAPSED_CLASS, isCollapsed);
  header.style.height = prevHeight;
  // Vacía el cambio de clase y de alto antes de devolver la transición: si no, al restaurarla
  // arrancaría una transición espuria hacia el estado restaurado.
  header.getBoundingClientRect();
  header.classList.remove(MEASURING_CLASS);
  return { expanded, collapsed };
};

/**
 * Lo que el usuario ve dentro del header, como texto: el HTML de los hijos. Es una LECTURA pura (no
 * toca el DOM) y no incluye al `<header>` mismo, así que ni sus clases de estado (colapsado,
 * animando, pegado) ni el alto que escribimos nosotros la cambian. Sirve para decidir si hay que
 * volver a medir sin depender de la identidad de los `ReactNode` de las props.
 */
const contentSignature = (header: HTMLElement): string => header.innerHTML;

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
  back,
  leading,
  labels,
  subtitle,
  meta,
  actions,
  chip,
  breadcrumbs,
  mutedBreadcrumbs = false,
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
  const tx = useLabels("pageHeader", DEFAULT_PAGE_HEADER_LABELS, labels);
  /* ---- Acciones en una fila: cuántas (desde el final) entran; las demás van al menú ⋯ ---- */
  const actionItems = flattenActions(actions);
  const actionCount = actionItems.length;
  const [inView, setInView] = useState(actionCount);
  const phone = useMediaQuery(PAGE_HEADER_PHONE_QUERY);
  // Ancho medido de cada acción (por posición): las que están en el menú no se pueden medir.
  const actionWidths = useRef<number[]>([]);
  // Último ancho con el que se acomodaron las acciones, para que su observer ignore los cambios de
  // alto de la animación de colapso. `-1` es "todavía no se midió": un ancho real nunca es negativo.
  const fitWidthRef = useRef(-1);
  const lastActionCount = useRef(actionCount);
  if (lastActionCount.current !== actionCount) {
    lastActionCount.current = actionCount;
    actionWidths.current = [];
    setInView(actionCount);
  }
  const hero = variant === "hero";
  const plain = variant === "plain";
  const hasLeading = leading !== undefined && leading !== null && leading !== false;
  const hasCrumbs = breadcrumbs !== undefined && breadcrumbs.length > 0;
  const collapseOnScroll = collapseOnScrollProp ?? !(hero || plain);
  const sticky = stickyProp ?? !(hero || plain);
  const columna = hero ? resolveContentWidth(maxWidth) : undefined;
  const { collapsed, sentinelRef } = useScrollCollapse({ root: scrollRoot });
  const isCollapsed = collapseOnScroll && collapsed;
  const headerRef = useRef<HTMLElement | null>(null);
  const headerRefs = useMergedRefs(headerRef, ref);
  useStickyEdge(headerRef, sticky);
  const heightsRef = useRef<KapiPageHeaderHeights>({ expanded: 0, collapsed: 0 });
  const isCollapsedRef = useRef(isCollapsed);
  isCollapsedRef.current = isCollapsed;
  // El primer layout se aplica sin transición (mismo patrón `is-ready` del indicador deslizante).
  const readyRef = useRef(false);
  // Volver a medir en medio de una animación la cortaría: `measureHeights` apaga la transición y
  // `applyBox` salta al valor final. Un re-render del consumidor mientras el header anima es de lo
  // más común (scrollear suele cambiar estado), así que la medición se pospone.
  const animatingRef = useRef(false);
  // La medición vigente, para que el efecto de contenido (abajo) la dispare sin ser dueño del observer.
  const remeasureRef = useRef<(() => boolean) | null>(null);
  // Firma del contenido con el que se midió por última vez. `null` = todavía no se midió.
  const measuredSignatureRef = useRef<string | null>(null);

  // Efecto A · medición. Mide los dos altos naturales y aplica el estado actual sin animar. Va en
  // `useLayoutEffect` y escribe directo al DOM para que todo caiga en el MISMO frame que el cambio.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const remeasure = () => {
      if (animatingRef.current) return false;
      heightsRef.current = measureHeights(header, isCollapsedRef.current);
      applyBox(header, settledBox(heightsRef.current, isCollapsedRef.current), false);
      return true;
    };
    remeasureRef.current = remeasure;
    if (remeasure()) measuredSignatureRef.current = contentSignature(header);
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
    let lastWidth = layoutSizeOf(header).width;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      if (width === lastWidth) return;
      lastWidth = width;
      remeasure();
    });
    observer.observe(header);
    /* La densidad de la raíz mueve el relleno vertical de la banda, así que mueve el alto
       expandido… y el observer de arriba ignora el alto A PROPÓSITO (lee el comentario: el padding
       transiciona y reaccionar al alto dispararía en cada frame del colapso). Sin esto la reserva
       queda con el valor de la densidad anterior y el espaciador deja de cerrar: medido en Chromium,
       `compact` se pasaba 8px y `comfortable` quedaba 8px corto, con el contenido de abajo saltando
       al colapsar. Se mira el ATRIBUTO, no el alto, que es la señal exacta y no se repite por frame.
       Va sobre la raíz `.kapi` porque `data-density` puede aparecer y desaparecer (el valor
       `default` no escribe atributo), así que observar un ancestro que hoy no existe no alcanza. */
    const root = header.closest(".kapi");
    const densityObserver =
      root && typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            remeasure();
          })
        : null;
    densityObserver?.observe(root as Element, { attributes: true, attributeFilter: ["data-density"] });
    return () => {
      alive = false;
      observer.disconnect();
      densityObserver?.disconnect();
    };
    // Sólo lo que cambia el montaje del observer. El CONTENIDO (`title`, `actions`, `meta`…) NO va
    // acá: son `ReactNode`, objetos nuevos en cada render escritos inline, y medir muta el DOM (ver
    // `measureHeights`), así que depender de su identidad convertía cada render del padre en
    // mutaciones visibles para quien observe el header. Un cambio real de contenido lo ve el efecto
    // de abajo, que compara el DOM resultante.
  }, [collapseOnScroll, responsive]);

  // Efecto A' · contenido. Corre en cada render pero sólo LEE: vuelve a medir si el DOM de adentro
  // cambió de verdad (texto, nodos, atributos de los hijos), no si cambió una referencia. Sin deps,
  // y después de A, que es quien deja la primera firma. Si la medición se pospuso por una animación
  // la firma queda vieja, y el próximo render lo reintenta.
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header || measuredSignatureRef.current === null) return;
    const signature = contentSignature(header);
    if (signature === measuredSignatureRef.current) return;
    if (remeasureRef.current?.()) measuredSignatureRef.current = signature;
  });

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

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header || actionCount < 2) return undefined;
    const fit = () => {
      // En reposo, NUNCA a mitad del colapso. Al colapsar transicionan el `padding` del header, el
      // `font-size` del título y el `gap` de los botones de acción (ver el CSS), así que medir
      // durante la animación lee geometría de un estado que no existe: los anchos quedan guardados
      // mal en `actionWidths`, que es un ref y sobrevive a la animación, y las acciones saltan al ⋯
      // en pleno scroll y se quedan torcidas después. Es el mismo motivo por el que la medición de
      // los altos se pospone mientras anima.
      if (animatingRef.current) return;
      const box = header.querySelector(":scope > .kapi-pageheader__actions");
      if (!box) return;
      const shown = Array.from(box.children).filter((el) => !el.classList.contains("kapi-overflow"));
      const n = lastActionCount.current;
      shown.forEach((el, i) => {
        actionWidths.current[n - shown.length + i] = layoutSizeOf(el).width;
      });
      // Una acción que nunca se midió: se muestran todas una vez para medirla.
      if (actionWidths.current.filter((w) => w !== undefined).length < n) {
        setInView(n);
        return;
      }
      const style = computedStyleOf(header);
      const width =
        layoutSizeOf(header).width -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const lead = [":scope > .kapi-pageheader__back", ":scope > .kapi-pageheader__leading"]
        .map((sel) => header.querySelector(sel))
        .map((el) => (el ? layoutSizeOf(el).width : 0))
        .reduce((a, b) => a + b, 0);
      const gap = parseFloat(style.columnGap) || 0;
      const overflow = box.querySelector(".kapi-overflow");
      const more = (overflow && layoutSizeOf(overflow).width) || MORE_ESTIMATE;
      const narrow = responsive && width > 0 && width < NARROW_WIDTH;
      const next = pageHeaderActionsInView({
        widths: actionWidths.current.slice(0, n),
        available: width <= 0 ? 0 : Math.max(1, (width - lead) * (1 - TITLE_SHARE) - gap),
        more,
        gap: parseFloat(computedStyleOf(box).columnGap) || 0,
        narrow
      });
      setInView((v) => (v === next ? v : next));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return undefined;
    // Sólo cambios de ANCHO, igual que el observer de la medición de altos: el alto anima al
    // colapsar, así que sin este guard el observer dispara en cada frame de la animación.
    // El ancho va en un REF y no en una variable local porque este efecto no declara
    // dependencias: corre en cada render, y una local volvería a arrancar en cada uno dejando el
    // guard sin efecto.
    const ro = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      if (width === fitWidthRef.current) return;
      fitWidthRef.current = width;
      fit();
    });
    ro.observe(header);
    return () => ro.disconnect();
  });
  const kept =
    phone && responsive
      ? Math.min(1, actionCount)
      : Math.min(Math.max(inView, actionCount > 0 ? 1 : 0), actionCount);
  const overflowActions = actionItems.slice(0, actionCount - kept);
  const visibleActions = actionItems.slice(actionCount - kept);

  const classes = [
    "kapi-pageheader",
    sticky && "kapi-pageheader--sticky",
    hero && "kapi-pageheader--hero",
    plain && "kapi-pageheader--plain",
    hero && overlap && "kapi-pageheader--overlap",
    hero && bleed && "kapi-pageheader--bleed",
    responsive && "kapi-pageheader--cq",
    (back !== undefined || hasLeading) && "kapi-pageheader--lead",
    back !== undefined && hasCrumbs && "kapi-pageheader--crumbs",
    isCollapsed && "kapi-pageheader--collapsed",
    // Pegado al tope, colapse o no: de acá sale la banda opaca. Ver el porqué en el CSS.
    sticky && collapsed && "kapi-pageheader--stuck",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      {/* Ni pegado ni colapsando no hace falta: y en una columna flex con `gap` el centinela de 1px es
          un ítem más, que suma un `gap` arriba de la cabecera y corre una banda con margen negativo.
          Con `sticky` sí hace falta aunque no colapse: es la ÚNICA fuente de la señal «está pegado»,
          y de ella sale el fondo opaco de la barra. `hero` y `plain` siguen sin centinela: arrancan
          sin `sticky` y sin colapso, así que la condición les da falso igual. */}
      {(collapseOnScroll || sticky) && (
        <div ref={sentinelRef} className="kapi-pageheader__sentinel" aria-hidden />
      )}
      <header
        {...rest}
        ref={headerRefs}
        {...slot(PAGEHEADER_SLOTS, "root", classNames, classes)}
        style={
          columna === undefined ? style : ({ "--kapi-pageheader-max": columna, ...style } as typeof style)
        }
      >
        {back !== undefined && (
          <div {...slot(PAGEHEADER_SLOTS, "back", classNames)}>
            <KapiButton
              variant="ghost"
              size="sm"
              iconOnly
              icon={<ArrowLeft className="kapi-flip-rtl" size={16} strokeWidth={2.2} aria-hidden="true" />}
              aria-label={back.label ?? tx.back}
              onClick={back.onClick}
              render={back.render ?? (back.href !== undefined ? <a href={back.href} /> : undefined)}
            />
          </div>
        )}
        {hasLeading && <div {...slot(PAGEHEADER_SLOTS, "leading", classNames)}>{leading}</div>}
        <div {...slot(PAGEHEADER_SLOTS, "main", classNames)}>
          {hasCrumbs && (
            <KapiBreadcrumb
              {...slot(PAGEHEADER_SLOTS, "breadcrumb", classNames)}
              items={breadcrumbs}
              muted={mutedBreadcrumbs}
            />
          )}
          <div {...slot(PAGEHEADER_SLOTS, "titleRow", classNames)}>
            <h1 {...slot(PAGEHEADER_SLOTS, "title", classNames)}>{title}</h1>
            {chip}
          </div>
          {subtitle && <div {...slot(PAGEHEADER_SLOTS, "subtitle", classNames)}>{subtitle}</div>}
          {meta && <div {...slot(PAGEHEADER_SLOTS, "meta", classNames)}>{meta}</div>}
        </div>
        {actionCount > 0 && (
          <div {...slot(PAGEHEADER_SLOTS, "actions", classNames)}>
            <OverflowActions
              items={overflowActions}
              label={tx.moreActions}
              slots={{
                button: slot(PAGEHEADER_SLOTS, "overflow", classNames),
                menu: slot(PAGEHEADER_SLOTS, "overflowMenu", classNames)
              }}
            />
            {visibleActions}
          </div>
        )}
      </header>
    </>
  );
}
