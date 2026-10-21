import {
  cloneElement,
  isValidElement,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode
} from "react";
import { joinIds } from "../inputs/fieldLogic";
import { placePopover } from "./popoverLogic";
import "./overlays.css";
import { joinClasses, type CapyRootProps } from "../rootProps";

export type CapyTooltipSide = "right" | "left" | "top" | "bottom";

/** `className`/`style`/`id` van al envoltorio `<span class="capy-tip">` del disparador. */
export type CapyTooltipProps = CapyRootProps & {
  /** Texto del tooltip. */
  label: string;
  /** Disparador: el elemento que muestra el tooltip al pasar el mouse o enfocarlo. */
  children: ReactNode;
  /** Lado preferido: se respeta si entra; si no, va al opuesto. */
  prefer?: CapyTooltipSide;
};

const BUBBLE_MAX_WIDTH = 280;
const BUBBLE_CHAR_WIDTH = 7;
const BUBBLE_PADDING = 28;
const BUBBLE_GAP = 12;
const BUBBLE_HEIGHT = 44;

/** Ancho estimado de la burbuja (sin medirla), con tope. */
export const estimateTooltipWidth = (label: string): number =>
  Math.min(BUBBLE_MAX_WIDTH, String(label).length * BUBBLE_CHAR_WIDTH + BUBBLE_PADDING);

/**
 * Lado final del tooltip (auto-flip) con el motor `placePopover`: se respeta el lado pedido salvo que
 * la burbuja (tamaño estimado) no entre; entonces va al opuesto. Pura: recibe el rect del disparador y
 * el viewport (sin `bottom`/`left` se toman `top`/`right`; sin alto de viewport, abajo siempre entra).
 */
export const resolveTooltipSide = (
  prefer: CapyTooltipSide,
  rect: Pick<DOMRect, "top" | "right"> & Partial<Pick<DOMRect, "bottom" | "left">>,
  label: string,
  viewportWidth: number,
  viewportHeight = Number.POSITIVE_INFINITY
): CapyTooltipSide => {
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

/** `aria-describedby` del disparador: suma el id del tooltip al que ya traía (sin pisarlo ni repetir). */
export const tooltipDescribedBy = (existing: unknown, tipId: string): string | undefined =>
  joinIds(typeof existing === "string" ? existing : undefined, tipId);

/**
 * Tooltip Suave para íconos sueltos. Se muestra con hover y con foco de teclado (`:focus-visible`), se
 * descarta con Escape (WCAG 1.4.13) y el disparador lo referencia por `aria-describedby`. Al abrir mide
 * el disparador y abre del lado con espacio.
 */
export const CapyTooltip = ({
  label,
  children,
  prefer = "right",
  className,
  style,
  id
}: CapyTooltipProps) => {
  const tipId = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [side, setSide] = useState<CapyTooltipSide>(prefer);
  const [dismissed, setDismissed] = useState(false);

  const onEnter = () => {
    setDismissed(false);
    const el = ref.current;
    if (!el) return;
    setSide(
      resolveTooltipSide(prefer, el.getBoundingClientRect(), label, window.innerWidth, window.innerHeight)
    );
  };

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
      className={joinClasses("capy-tip", className)}
      style={style}
      ref={ref}
      data-side={side}
      data-dismissed={dismissed || undefined}
      aria-describedby={single ? undefined : tipId}
      onMouseEnter={onEnter}
      onFocus={onEnter}
      onMouseLeave={() => setDismissed(false)}
      onBlur={() => setDismissed(false)}
      onKeyDown={onKeyDown}
    >
      {trigger}
      <span className="capy-tip__bubble" role="tooltip" id={tipId}>
        {label}
      </span>
    </span>
  );
};
