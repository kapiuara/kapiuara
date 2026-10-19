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
import "./overlays.css";

export type CapyTooltipSide = "right" | "left" | "top" | "bottom";

export type CapyTooltipProps = {
  /** Texto del tooltip. */
  label: string;
  children: ReactNode;
  /** Lado preferido. top/bottom flipean en vertical; el resto (right/left) en horizontal. */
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
 * Lado final del tooltip (auto-flip). Pura: recibe el rect del disparador y el ancho de viewport.
 * top→bottom si no entra arriba; right→left si no entra a la derecha.
 */
export const resolveTooltipSide = (
  prefer: CapyTooltipSide,
  rect: Pick<DOMRect, "top" | "right">,
  label: string,
  viewportWidth: number
): CapyTooltipSide => {
  if (prefer === "top" || prefer === "bottom") return rect.top - BUBBLE_HEIGHT < 0 ? "bottom" : "top";
  return rect.right + BUBBLE_GAP + estimateTooltipWidth(label) > viewportWidth ? "left" : "right";
};

/** `aria-describedby` del disparador: suma el id del tooltip al que ya traía (sin pisarlo ni repetir). */
export const tooltipDescribedBy = (existing: unknown, tipId: string): string | undefined =>
  joinIds(typeof existing === "string" ? existing : undefined, tipId);

/**
 * Tooltip Suave para íconos sueltos. Se muestra con hover y con foco de teclado (`:focus-visible`), se
 * descarta con Escape (WCAG 1.4.13) y el disparador lo referencia por `aria-describedby`. Al abrir mide
 * el disparador y abre del lado con espacio.
 */
export const CapyTooltip = ({ label, children, prefer = "right" }: CapyTooltipProps) => {
  const tipId = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [side, setSide] = useState<CapyTooltipSide>(prefer);
  const [dismissed, setDismissed] = useState(false);

  const onEnter = () => {
    setDismissed(false);
    const el = ref.current;
    if (!el) return;
    setSide(resolveTooltipSide(prefer, el.getBoundingClientRect(), label, window.innerWidth));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === "Escape" && !dismissed) setDismissed(true);
  };

  // Un único elemento hijo es el disparador real (botón, link…): recibe el aria-describedby.
  // Con texto u otros nodos sueltos lo lleva el wrapper.
  const single = isValidElement(children)
    ? (children as ReactElement<{ "aria-describedby"?: string }>)
    : null;
  const trigger = single
    ? cloneElement(single, {
        "aria-describedby": tooltipDescribedBy(single.props["aria-describedby"], tipId)
      })
    : children;

  return (
    <span
      className="capy-tip"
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

export default CapyTooltip;
