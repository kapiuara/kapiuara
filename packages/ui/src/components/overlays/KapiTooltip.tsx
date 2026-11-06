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
import "./overlays.css";
import { joinClasses, type KapiRootProps } from "../rootProps";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { resolveDirection, type KapiDir } from "../../hooks/directionLogic";
import { useKapiDir } from "../locale/KapiLocaleProvider";
import { winOf } from "../../hooks/ownerDocument";

/** Lado físico de la burbuja (el que se dibuja y el que elige el motor). */
type TooltipPhysicalSide = "right" | "left" | "top" | "bottom";

/**
 * Lado del tooltip: físico (`right`/`left`, igual en las dos direcciones) o lógico (`start`/`end`,
 * sigue la dirección del texto: `end` es la derecha en LTR y la izquierda en RTL).
 */
export type KapiTooltipSide = TooltipPhysicalSide | "start" | "end";

/** `className`/`style`/`id` van al envoltorio `<span class="kapi-tip">` del disparador. */
export type KapiTooltipProps = KapiRootProps<HTMLSpanElement> & {
  /** Texto del tooltip. */
  label: string;
  /** Disparador: el elemento que muestra el tooltip al pasar el mouse o enfocarlo. */
  children: ReactNode;
  /** Lado preferido: se respeta si entra; si no, va al opuesto. @default "end" */
  prefer?: KapiTooltipSide | undefined;
};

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

/** Ancho estimado de la burbuja (sin medirla), con tope. */
export const estimateTooltipWidth = (label: string): number =>
  Math.min(BUBBLE_MAX_WIDTH, String(label).length * BUBBLE_CHAR_WIDTH + BUBBLE_PADDING);

/**
 * Lado final del tooltip (auto-flip) con el motor `placePopover`: se respeta el lado pedido salvo que
 * la burbuja (tamaño estimado) no entre; entonces va al opuesto. Pura: recibe el rect del disparador y
 * el viewport (sin `bottom`/`left` se toman `top`/`right`; sin alto de viewport, abajo siempre entra).
 */
export const resolveTooltipSide = (
  prefer: TooltipPhysicalSide,
  rect: Pick<DOMRect, "top" | "right"> & Partial<Pick<DOMRect, "bottom" | "left">>,
  label: string,
  viewportWidth: number,
  viewportHeight = Number.POSITIVE_INFINITY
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
  return placePopover(
    anchor,
    { width: estimateTooltipWidth(label), height: BUBBLE_HEIGHT },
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

/** `el.matches(selector)` sin romper donde el selector no existe (navegador viejo, jsdom): `null`. */
const matchesSafe = (el: Element, selector: string): boolean | null => {
  try {
    return el.matches(selector);
  } catch {
    return null;
  }
};

/** `aria-describedby` del disparador: suma el id del tooltip al que ya traía (sin pisarlo ni repetir). */
export const tooltipDescribedBy = (existing: unknown, tipId: string): string | undefined =>
  joinIds(typeof existing === "string" ? existing : undefined, tipId);

/**
 * Tooltip para íconos sueltos. Se muestra con hover y con foco de teclado (`:focus-visible`), se
 * descarta con Escape (WCAG 1.4.13) y el disparador lo referencia por `aria-describedby`. Al abrir mide
 * el disparador y abre del lado con espacio.
 */
export const KapiTooltip = ({
  label,
  children,
  prefer = "end",
  className,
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

  const [open, setOpen] = useState(false);
  // Abierto mientras haya hover O foco: salir con el mouse no lo cierra si el foco sigue en el disparador.
  const active = useRef({ hover: false, focus: false });

  // Mide el disparador, elige el lado con espacio y fija el punto de la burbuja (coordenadas de viewport).
  const place = () => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vp = placementViewport(el);
    const next = resolveTooltipSide(
      physicalTooltipSide(prefer, resolveDirection(el, providerDir)),
      rect,
      label,
      vp.width,
      vp.height
    );
    const { x, y } = tooltipAnchor(next, rect);
    el.style.setProperty("--kapi-tip-x", `${Math.round(x)}px`);
    el.style.setProperty("--kapi-tip-y", `${Math.round(y)}px`);
    setSide(next);
  };
  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
  });

  // La burbuja va a la top layer (`popover="manual"`): ni el overflow ni un `transform` de un ancestro
  // (panel del offcanvas, modal animando) la recortan o la corren. Sin soporte de popover, el CSS
  // (`@supports`) la deja `absolute` dentro del disparador, como antes.
  const bubbleRef = useRef<HTMLSpanElement>(null);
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

  const activate = (via: "hover" | "focus") => {
    active.current[via] = true;
    setDismissed(false);
    setOpen(true);
    place();
    showBubble(true);
  };
  const deactivate = (via: "hover" | "focus") => {
    active.current[via] = false;
    if (active.current.hover || active.current.focus) return;
    setDismissed(false);
    setOpen(false);
    showBubble(false);
  };

  // Abierto, sigue al disparador si algo scrollea o cambia el tamaño de la ventana (con el `place` más reciente).
  useEffect(() => {
    if (!open) return undefined;
    const view = winOf(ref.current);
    return onViewportChange(() => placeRef.current(), view ? { target: view } : {});
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === "Escape" && !dismissed) setDismissed(true);
  };

  // Un único elemento hijo es el disparador real (botón, link…): recibe el aria-describedby.
  // Con texto u otros nodos sueltos lo lleva el wrapper.
  const single = isValidElement(children)
    ? (children as ReactElement<{ "aria-describedby"?: string | undefined }>)
    : null;
  const trigger = single
    ? cloneElement(single, {
        "aria-describedby": tooltipDescribedBy(single.props["aria-describedby"], tipId)
      })
    : children;

  return (
    <span
      id={id}
      className={joinClasses("kapi-tip", className)}
      style={style}
      ref={wrapRefs}
      data-side={side}
      data-dismissed={dismissed || undefined}
      aria-describedby={single ? undefined : tipId}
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
      <span ref={bubbleRef} className="kapi-tip__bubble" role="tooltip" id={tipId} popover="manual">
        {label}
      </span>
    </span>
  );
};
