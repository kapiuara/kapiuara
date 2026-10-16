import { useRef, useState, type ReactNode } from "react";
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

/** Tooltip Suave para íconos sueltos. Al hover mide el disparador y abre del lado con espacio. */
export const CapyTooltip = ({ label, children, prefer = "right" }: CapyTooltipProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [side, setSide] = useState<CapyTooltipSide>(prefer);

  const onEnter = () => {
    const el = ref.current;
    if (!el) return;
    setSide(resolveTooltipSide(prefer, el.getBoundingClientRect(), label, window.innerWidth));
  };

  return (
    <span className="capy-tip" ref={ref} data-side={side} onMouseEnter={onEnter}>
      {children}
      <span className="capy-tip__bubble" role="tooltip">
        {label}
      </span>
    </span>
  );
};

export default CapyTooltip;
