import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode
} from "react";
import { joinIds } from "../inputs/fieldLogic";
import { placePopover } from "./popoverLogic";
import { onViewportChange } from "../../hooks/rafThrottle";
import { placementViewport } from "../../hooks/viewportInsetLogic";
import "./KapiTooltip.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import { TOOLTIP_SLOTS } from "./tooltipSlots";
import type { KapiClassNames } from "../slotCatalog";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { resolveDirection, type KapiDir } from "../../hooks/directionLogic";
import { useKapiDir } from "../locale/KapiLocaleProvider";
import { winOf } from "../../hooks/ownerDocument";
import { joinClasses } from "../rootProps";

/** Partes de `KapiTooltip` que acepta `classNames`. */
export type KapiTooltipClassNames = KapiClassNames<"tooltip">;

/** Lado físico de la burbuja (el que se dibuja y el que elige el motor). */
type TooltipPhysicalSide = "right" | "left" | "top" | "bottom";

/**
 * Lado del tooltip: físico (`right`/`left`, igual en las dos direcciones) o lógico (`start`/`end`,
 * sigue la dirección del texto: `end` es la derecha en LTR y la izquierda en RTL).
 */
export type KapiTooltipSide = TooltipPhysicalSide | "start" | "end";

/** Lo común a las dos formas de usarlo (envolviendo al disparador o apuntándolo por id). */
type KapiTooltipBase = KapiRootProps<HTMLSpanElement> & {
  /** Contenido del tooltip. Puede ser texto o nodos (`<strong>`, varias partes). */
  label: ReactNode;
  /** Lado preferido: se respeta si entra; si no, va al opuesto. @default "end" */
  prefer?: KapiTooltipSide | undefined;
  /** Apagado: no se abre y no describe al disparador (no deja un `aria-describedby` a una burbuja que no se ve). */
  disabled?: boolean | undefined;
  /** Deja que el texto corte en varias líneas (tope 280px). Sin esto va en una sola, que es lo que conviene a un ícono. */
  multiline?: boolean | undefined;
  /** Milisegundos de espera antes de abrir con el mouse. Salir antes cancela. El foco de teclado NO espera. @default 0 */
  openDelay?: number | undefined;
  /**
   * Abre y cierra desde afuera. Con la prop definida el estado es del consumidor: el hover y el foco
   * dejan de abrirlo y cerrarlo. Sin ella, lo maneja el componente.
   */
  opened?: boolean | undefined;
  /** Clases por parte: `classNames={{ bubble: "mi-burbuja" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiTooltipClassNames | undefined;
  /**
   * Dibuja una flecha en la burbuja que apunta al disparador. Sale del lado RESUELTO (si la burbuja
   * se dio vuelta por falta de espacio, la flecha también) y toma el color de la burbuja.
   * @default false
   */
  arrow?: boolean | undefined;
};

/**
 * `className`/`style`/`id` van al envoltorio `<span class="kapi-tip">`.
 *
 * Con un único elemento de disparador y sin `className` ni `style`, el envoltorio no tiene caja
 * propia (`display: contents`): el disparador sigue siendo flex o grid item de su contenedor, como
 * si el tooltip no estuviera. Estilar el envoltorio es pedir que exista, así que con `className` o
 * `style` conserva su caja (`inline-flex`), igual que con texto suelto, donde es el disparador.
 *
 * Dos formas, y el tipo obliga a elegir una: **envolviendo** al disparador (`children`) o
 * **apuntándolo por id** (`target`), que no agrega ningún nodo alrededor.
 */
export type KapiTooltipProps =
  | (KapiTooltipBase & {
      /** Disparador: el elemento que muestra el tooltip al pasar el mouse o enfocarlo. */
      children: ReactNode;
      /** No aplica envolviendo al disparador. */
      target?: undefined;
    })
  | (KapiTooltipBase & {
      /**
       * `id` del elemento que dispara el tooltip. El componente no lo envuelve: le cuelga los
       * eventos y le pone `aria-describedby`, así el layout del disparador no cambia. Es la forma
       * que necesita `UncontrolledTooltip target={id}` al migrar.
       */
      target: string;
      /** No aplica apuntando por id: el disparador es el elemento del `target`. */
      children?: undefined;
    });

const BUBBLE_MAX_WIDTH = 280;
const BUBBLE_CHAR_WIDTH = 7;
const BUBBLE_PADDING = 28;
const BUBBLE_GAP = 12;
const BUBBLE_HEIGHT = 44;

/** Lado físico de `side` para la dirección del texto: `start`/`end` se resuelven; el resto pasa tal cual. */
export const physicalTooltipSide = (side: KapiTooltipSide, dir: KapiDir): TooltipPhysicalSide => {
  if (side === "end") return dir === "rtl" ? "left" : "right";
  if (side === "start") return dir === "rtl" ? "right" : "left";
  return side;
};

/**
 * Ancho estimado de la burbuja (sin medirla), con tope.
 *
 * Un `label` que no es texto no se puede medir contando caracteres, así que se asume el tope: el
 * efecto es que el lado se da vuelta un poco antes de lo necesario, que es el error barato. Al
 * revés —asumir angosto— la burbuja se saldría de la ventana.
 */
export const estimateTooltipWidth = (label: ReactNode): number =>
  typeof label === "string" || typeof label === "number"
    ? Math.min(BUBBLE_MAX_WIDTH, String(label).length * BUBBLE_CHAR_WIDTH + BUBBLE_PADDING)
    : BUBBLE_MAX_WIDTH;

/**
 * Lado final del tooltip (auto-flip) con el motor `placePopover`: se respeta el lado pedido salvo que
 * la burbuja (su `width` medido o, si falta, el estimado) no entre; entonces va al opuesto. Pura: recibe el rect del disparador y
 * el viewport (sin `bottom`/`left` se toman `top`/`right`; sin alto de viewport, abajo siempre entra).
 */
export const resolveTooltipSide = (
  prefer: TooltipPhysicalSide,
  rect: Pick<DOMRect, "top" | "right"> & Partial<Pick<DOMRect, "bottom" | "left">>,
  label: ReactNode,
  viewportWidth: number,
  viewportHeight = Number.POSITIVE_INFINITY,
  width = estimateTooltipWidth(label)
): TooltipPhysicalSide => {
  const bottom = rect.bottom ?? rect.top;
  const left = rect.left ?? rect.right;
  const anchor = {
    top: rect.top,
    bottom,
    left,
    right: rect.right,
    width: rect.right - left,
    height: bottom - rect.top
  };
  const vertical = prefer === "top" || prefer === "bottom";
  const need = width + BUBBLE_GAP;
  // En una pantalla angosta puede no entrar a ningún costado: arriba, o abajo si tampoco hay lugar.
  if (!vertical && rect.right + need > viewportWidth && left - need < 0)
    return rect.top >= BUBBLE_HEIGHT ? "top" : "bottom";
  return placePopover(
    anchor,
    { width, height: BUBBLE_HEIGHT },
    { width: viewportWidth, height: viewportHeight },
    { side: prefer, offset: vertical ? 0 : BUBBLE_GAP, flip: "if-overflow", shift: false }
  ).side;
};

/** Separación entre el disparador y la burbuja: al costado y arriba/abajo. */
const SIDE_GAP = 10;
const VERTICAL_GAP = 8;

/**
 * Opciones del motor para el punto de la burbuja: centrado en el disparador, sin vuelta (el lado ya lo
 * eligió `resolveTooltipSide`) y sin acotar (el CSS corre la burbuja desde el punto; pegado a un borde,
 * el punto puede quedar fuera de la ventana).
 */
const TOOLTIP_POINT_PLACEMENT = {
  align: "center",
  flip: false,
  shift: false,
  mainMin: Number.NEGATIVE_INFINITY
} as const;

/**
 * Punto de la burbuja en coordenadas de viewport según el lado (la burbuja es `position: fixed`, así no la
 * recorta un contenedor con overflow, como el panel plegado o la zona que scrollea del rail). El CSS la
 * corre desde ese punto (centrada en el eje que corresponda). Sale del motor `placePopover` con un
 * flotante de 0×0: el punto es la esquina que el motor calcula a `offset` del lado pedido.
 */
export const tooltipAnchor = (
  side: TooltipPhysicalSide,
  rect: Pick<DOMRect, "top" | "bottom" | "left" | "right">
): { x: number; y: number } => {
  const vertical = side === "top" || side === "bottom";
  const { top, left } = placePopover(
    // Campo por campo: un `DOMRect` trae sus lados como getters del prototipo y un spread los pierde.
    {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
      width: rect.right - rect.left,
      height: rect.bottom - rect.top
    },
    { width: 0, height: 0 },
    // Sin vuelta ni acotado, el motor no mira la ventana.
    { width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY },
    { ...TOOLTIP_POINT_PLACEMENT, side, offset: vertical ? VERTICAL_GAP : SIDE_GAP }
  );
  return { x: left, y: top };
};

/** Margen mínimo de la burbuja al borde de la ventana. El `max-width` del CSS deja el mismo a cada lado. */
const EDGE_MARGIN = 8;

/** Cuánto correr una burbuja centrada en `x` para que entre en la ventana. */
export const tooltipShift = (x: number, width: number, viewportWidth: number): number => {
  const half = width / 2;
  const min = half + EDGE_MARGIN;
  const max = viewportWidth - half - EDGE_MARGIN;
  return max < min ? viewportWidth / 2 - x : Math.min(Math.max(x, min), max) - x;
};

/** `el.matches(selector)` sin romper donde el selector no existe (navegador viejo, jsdom): `null`. */
const matchesSafe = (el: Element, selector: string): boolean | null => {
  try {
    return el.matches(selector);
  } catch {
    return null;
  }
};

/**
 * El envoltorio no tiene caja propia (`.kapi-tip--contents`) cuando envuelve un único elemento y
 * nadie lo estila. Con texto suelto el envoltorio ES el disparador; con `className`, `style` o la
 * parte `root` el consumidor (o un componente propio, como las columnas de `KapiBarChart`) le está
 * dando forma a esa caja, y quitársela haría que esos estilos no tengan dónde caer.
 */
export const tooltipWrapperIsTransparent = ({
  singleElement,
  className,
  style,
  rootClassName
}: {
  singleElement: boolean;
  className?: string | undefined;
  style?: object | undefined;
  rootClassName?: string | undefined;
}): boolean => singleElement && !className && style === undefined && !rootClassName;

/** `aria-describedby` del disparador: suma el id del tooltip al que ya traía (sin pisarlo ni repetir). */
export const tooltipDescribedBy = (existing: unknown, tipId: string): string | undefined =>
  joinIds(typeof existing === "string" ? existing : undefined, tipId);

/**
 * Tooltip para íconos sueltos. Se muestra con hover y con foco de teclado (`:focus-visible`), se
 * descarta con Escape (WCAG 1.4.13) y el disparador lo referencia por `aria-describedby`. Al abrir mide
 * el disparador y abre del lado con espacio.
 *
 * Dos formas: **envolviendo** al disparador (`children`) o **apuntándolo por id** (`target`), que no
 * agrega ningún nodo alrededor y es la que necesita la migración de `UncontrolledTooltip`.
 */
export const KapiTooltip = ({
  label,
  children,
  target,
  prefer = "end",
  disabled,
  multiline,
  openDelay = 0,
  opened,
  arrow = false,
  className,
  classNames,
  style,
  id,
  ref: refProp
}: KapiTooltipProps) => {
  const tipId = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const wrapRefs = useMergedRefs(ref, refProp);
  // Antes de abrir no hay DOM medido: la dirección del provider (o LTR); al abrir, la del disparador.
  const providerDir = useKapiDir();
  const [side, setSide] = useState<TooltipPhysicalSide>(() =>
    physicalTooltipSide(prefer, resolveDirection(null, providerDir))
  );
  const [dismissed, setDismissed] = useState(false);
  const [selfOpen, setSelfOpen] = useState(false);
  // Si el efecto controlado vio el tooltip abierto en su corrida anterior; con eso distingue la
  // transición de cerrado a abierto de un re-render por otra prop.
  const abiertoAntes = useRef(false);

  // Con `opened` el estado es del consumidor y el hover deja de moverlo. Sin la prop, es interno.
  const controlled = opened !== undefined;
  const open = disabled ? false : (opened ?? selfOpen);

  // Abierto mientras haya hover O foco: salir con el mouse no lo cierra si el foco sigue en el disparador.
  const active = useRef({ hover: false, focus: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelDelay = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  // Un único elemento de disparador y un envoltorio que nadie estila: el envoltorio no tiene caja.
  const single = target === undefined && isValidElement(children);
  const transparent = tooltipWrapperIsTransparent({
    singleElement: single,
    className,
    style,
    rootClassName: classNames?.root
  });

  // El elemento que dispara: el del `target`; sin caja propia, el hijo; si no, el envoltorio.
  const triggerRef = useRef<HTMLElement | null>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const anchorEl = (): HTMLElement | null => {
    if (triggerRef.current) return triggerRef.current;
    const child = transparent ? ref.current?.firstElementChild : null;
    // Un hijo que no dibuja nada deja a la burbuja como primer elemento: ahí se mide el envoltorio.
    return child instanceof HTMLElement && child !== bubbleRef.current ? child : ref.current;
  };

  // Mide el disparador, elige el lado con espacio y fija el punto de la burbuja (coordenadas de viewport).
  const place = () => {
    const anchor = anchorEl();
    const host = ref.current;
    if (!anchor || !host) return;
    const rect = anchor.getBoundingClientRect();
    const vp = placementViewport(anchor);
    const width = bubbleRef.current?.offsetWidth ?? 0;
    const next = resolveTooltipSide(
      physicalTooltipSide(prefer, resolveDirection(anchor, providerDir)),
      rect,
      label,
      vp.width,
      vp.height,
      width || undefined
    );
    const { x, y } = tooltipAnchor(next, rect);
    // Las variables van al envoltorio, que es quien contiene a la burbuja en las dos formas.
    // Arriba o abajo se corre para no salirse; la flecha descuenta lo corrido y sigue mirando al disparador.
    const vertical = next === "top" || next === "bottom";
    const shift = vertical && width > 0 ? Math.round(tooltipShift(x, width, vp.width)) : 0;
    host.style.setProperty("--kapi-tip-shift", `${shift}px`);
    host.style.setProperty("--kapi-tip-x", `${Math.round(x) + shift}px`);
    host.style.setProperty("--kapi-tip-y", `${Math.round(y)}px`);
    // El estado llega al DOM recién en el próximo render: el lado va ya, junto con su posición.
    host.dataset.side = next;
    setSide(next);
  };
  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
  });

  // La burbuja va a la top layer (`popover="manual"`): ni el overflow ni un `transform` de un ancestro
  // (panel del offcanvas, modal animando) la recortan o la corren. Sin soporte de popover, el CSS
  // (`@supports`) la deja `absolute` dentro del disparador, como antes.
  const shown = useRef(false);
  const showBubble = (show: boolean) => {
    const bubble = bubbleRef.current;
    if (!bubble || typeof bubble.showPopover !== "function") return;
    // Estado real del popover (el navegador puede cerrarlo solo); el ref es el respaldo si el selector no existe.
    const isOpen = matchesSafe(bubble, ":popover-open") ?? shown.current;
    if (show && !isOpen) bubble.showPopover();
    if (!show && isOpen) bubble.hidePopover();
    shown.current = show;
  };

  const abrir = () => {
    setDismissed(false);
    setSelfOpen(true);
    // Por el ref, no `place()` directo. En modo `target` los listeners del DOM se cuelgan una sola
    // vez y `label`/`prefer` no están en las dependencias de ese efecto, así que siguen viendo el
    // `place` del render en que se colgaron: con el closure viejo, cambiar la etiqueta medía el
    // ancho de la anterior y podía elegir el lado equivocado. `placeRef` existe para esto.
    // Primero se muestra: oculta no tiene ancho que medir. Las dos cosas pasan antes del paint.
    showBubble(true);
    placeRef.current();
  };

  const activate = (via: "hover" | "focus") => {
    if (disabled || controlled) return;
    active.current[via] = true;
    // El foco de teclado no espera: quien navega con el teclado ya decidió pararse acá. La espera
    // existe para que pasar el mouse por encima de camino a otra cosa no encienda nada.
    if (via === "focus" || openDelay <= 0) {
      cancelDelay();
      abrir();
      return;
    }
    cancelDelay();
    timer.current = setTimeout(() => {
      timer.current = null;
      if (active.current.hover || active.current.focus) abrir();
    }, openDelay);
  };

  const deactivate = (via: "hover" | "focus") => {
    if (disabled || controlled) return;
    active.current[via] = false;
    if (active.current.hover || active.current.focus) return;
    cancelDelay();
    setDismissed(false);
    setSelfOpen(false);
    showBubble(false);
  };

  // Con `opened`, el popover sigue a la prop (el consumidor no dispara hover ni foco).
  useLayoutEffect(() => {
    if (!controlled) return;
    if (open) {
      // Rearma el descarte, pero SÓLO en la transición de cerrado a abierto. `activate` y
      // `deactivate` son los únicos otros lugares que lo hacen y los dos salen temprano cuando es
      // controlado, así que sin esto un Escape deja `dismissed` puesto para siempre: `data-open` es
      // `open && !dismissed`, y el tooltip no se vuelve a mostrar en toda la vida del componente.
      //
      // Lo de la transición no es detalle: este efecto también depende de `label` y `prefer`, así
      // que rearmar en cada corrida hacía que una etiqueta que se actualiza sola volviera a mostrar
      // un tooltip que la persona ya había descartado con Escape.
      if (!abiertoAntes.current) setDismissed(false);
      showBubble(true);
      place();
    } else showBubble(false);
    abiertoAntes.current = open;
    // `label` entra porque cambia el ancho estimado y con él el lado elegido.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, open, label, prefer]);

  /*
   * `disabled` no alcanza con enmascarar `open`: eso sólo saca `data-open`. Si el tooltip ya estaba
   * abierto, el popover sigue MOSTRADO y `.kapi-tip:hover:not([data-dismissed]) .kapi-tip__bubble`
   * (en `kapi.css`) lo sigue revelando con el mouse encima; un `openDelay` pendiente puede abrirlo
   * después; y `selfOpen` quedaría en true para cuando `disabled` vuelva a false, así que
   * reaparecería sin que nadie pase por arriba. Apagarlo de verdad es cerrar el popover y olvidar
   * el estado interno.
   */
  useEffect(() => {
    if (!disabled) return;
    cancelDelay();
    active.current.hover = false;
    active.current.focus = false;
    setSelfOpen(false);
    showBubble(false);
    // Sólo `disabled`: `cancelDelay` y `showBubble` se recrean en cada render, y ponerlos acá haría
    // correr el efecto siempre. Lo que tiene que dispararlo es el cambio de la prop.
  }, [disabled]);

  useEffect(() => cancelDelay, []);

  // Abierto, sigue al disparador si algo scrollea o cambia el tamaño de la ventana (con el `place` más reciente).
  useEffect(() => {
    if (!open) return undefined;
    const view = winOf(ref.current);
    return onViewportChange(() => placeRef.current(), view ? { target: view } : {});
  }, [open]);

  const dismiss = () => setDismissed(true);
  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === "Escape" && !dismissed) dismiss();
  };

  /**
   * Modo `target`: el disparador es un elemento que ya está en el DOM y NO se envuelve, así que los
   * eventos y el `aria-describedby` se cuelgan a mano. Se limpia todo al desmontar o al cambiar de
   * id: un `aria-describedby` que apunta a una burbuja que ya no existe es peor que ninguno, porque
   * el lector anuncia el nombre y después nada.
   */
  useEffect(() => {
    if (target === undefined) return undefined;
    const host = ref.current;
    const doc = host?.ownerDocument ?? (typeof document === "undefined" ? null : document);
    const el = doc?.getElementById(target) ?? null;
    triggerRef.current = el;
    if (!el || disabled) return undefined;

    const previo = el.getAttribute("aria-describedby");
    const described = tooltipDescribedBy(previo, tipId);
    if (described !== undefined) el.setAttribute("aria-describedby", described);

    const onEnter = () => activate("hover");
    const onLeave = () => deactivate("hover");
    const onFocusIn = () => {
      if (matchesSafe(el, ":focus-visible") ?? true) activate("focus");
    };
    const onFocusOut = () => deactivate("focus");
    const onKey = (event: Event) => {
      if ((event as globalThis.KeyboardEvent).key === "Escape") dismiss();
    };
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("focus", onFocusIn);
    el.addEventListener("blur", onFocusOut);
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("focus", onFocusIn);
      el.removeEventListener("blur", onFocusOut);
      el.removeEventListener("keydown", onKey);
      // Deja el atributo como estaba, no vacío: el disparador podía tener su propia descripción.
      if (previo === null) el.removeAttribute("aria-describedby");
      else el.setAttribute("aria-describedby", previo);
      triggerRef.current = null;
      active.current = { hover: false, focus: false };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, tipId, disabled, openDelay, controlled]);

  const burbuja = (
    <span
      ref={bubbleRef}
      {...slot(
        TOOLTIP_SLOTS,
        "bubble",
        classNames,
        joinClasses(multiline && "kapi-tip__bubble--multiline", arrow && "kapi-tip__bubble--arrow")
      )}
      role="tooltip"
      id={tipId}
      popover="manual"
    >
      {label}
    </span>
  );

  // Apuntando por id, el envoltorio contiene SÓLO la burbuja: no se mete en el layout del disparador.
  if (target !== undefined) {
    return (
      <span
        id={id}
        {...slot(TOOLTIP_SLOTS, "root", classNames, className)}
        style={style}
        ref={wrapRefs}
        data-side={side}
        data-open={open && !dismissed ? "" : undefined}
        data-dismissed={dismissed || undefined}
      >
        {burbuja}
      </span>
    );
  }

  // Un único elemento hijo es el disparador real (botón, link…): recibe el aria-describedby.
  // Con texto u otros nodos sueltos lo lleva el wrapper.
  const element = single ? (children as ReactElement<{ "aria-describedby"?: string | undefined }>) : null;
  const trigger =
    element && !disabled
      ? cloneElement(element, {
          "aria-describedby": tooltipDescribedBy(element.props["aria-describedby"], tipId)
        })
      : children;

  return (
    <span
      id={id}
      {...slot(
        TOOLTIP_SLOTS,
        "root",
        classNames,
        joinClasses(transparent && "kapi-tip--contents", className)
      )}
      style={style}
      ref={wrapRefs}
      data-side={side}
      data-open={open && !dismissed ? "" : undefined}
      data-dismissed={dismissed || undefined}
      aria-describedby={element || disabled ? undefined : tipId}
      onMouseEnter={() => activate("hover")}
      // Sólo el foco de teclado lo mantiene abierto (como el CSS): un clic con el mouse no lo deja colgado.
      onFocus={(event) => {
        if (matchesSafe(event.target, ":focus-visible") ?? true) activate("focus");
      }}
      onMouseLeave={() => deactivate("hover")}
      onBlur={() => deactivate("focus")}
      onKeyDown={onKeyDown}
    >
      {trigger}
      {burbuja}
    </span>
  );
};
