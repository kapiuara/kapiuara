import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode
} from "react";
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import { OverlayPortal } from "./overlayPortal";
import "./overlays.css";

/** closed → opening → open → closing → closed */
export type CapyPhotoViewState = "closed" | "opening" | "open" | "closing";
export type CapyPhotoViewEvent = "open" | "ready" | "close" | "end";

export type CapyPhotoViewProps = {
  /** Thumbnail (el elemento que se toca y desde el que viaja el visor). */
  children: ReactNode;
  /** Lo que se muestra agrandado (iniciales o una `<img>`). */
  content: ReactNode;
  /** Fondo del visor agrandado. */
  bg?: string;
  /** Color del texto del visor agrandado. */
  ink?: string;
};

type Rect = Pick<DOMRect, "top" | "left" | "width" | "height">;
type Viewport = { width: number; height: number };

/** Tamaño máximo del visor abierto (px). */
export const PHOTO_TARGET = 280;
const PHOTO_MARGIN = 16;
const PHOTO_TARGET_FONT = 92;
const PHOTO_TARGET_RADIUS = 24;
const THUMB_FONT_RATIO = 0.42;
/** Si `transitionend` no llega al cerrar, se completa el cierre después de este tiempo. */
export const PHOTO_CLOSE_FALLBACK_MS = 450;

/** Máquina de estados del visor. Pura: los eventos inválidos para el estado actual se ignoran. */
export const photoViewReducer = (
  state: CapyPhotoViewState,
  event: CapyPhotoViewEvent
): CapyPhotoViewState => {
  switch (event) {
    case "open":
      return state === "closed" ? "opening" : state;
    case "ready":
      return state === "opening" ? "open" : state;
    case "close":
      return state === "opening" || state === "open" ? "closing" : state;
    case "end":
      return state === "closing" ? "closed" : state;
  }
};

/** Demora del fallback de cierre: inmediato con movimiento reducido (no hay transición). */
export const photoCloseFallbackDelay = (reducedMotion: boolean): number =>
  reducedMotion ? 0 : PHOTO_CLOSE_FALLBACK_MS;

/** Geometría del elemento que viaja: el thumbnail (cerrado/abriendo/cerrando) o el centro (abierto). */
export const photoFlyStyle = (
  state: CapyPhotoViewState,
  rect: Rect | null,
  viewport: Viewport
): CSSProperties => {
  if (state === "open") {
    const size = Math.max(
      0,
      Math.min(PHOTO_TARGET, viewport.width - PHOTO_MARGIN * 2, viewport.height - PHOTO_MARGIN * 2)
    );
    return {
      top: (viewport.height - size) / 2,
      left: (viewport.width - size) / 2,
      width: size,
      height: size,
      borderRadius: PHOTO_TARGET_RADIUS,
      fontSize: (size * PHOTO_TARGET_FONT) / PHOTO_TARGET
    };
  }
  if (!rect) return {};
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    borderRadius: 999,
    fontSize: rect.height * THUMB_FONT_RATIO
  };
};

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Visor de foto/avatar con animación "que viaja" (FLIP): el thumbnail vuela al centro y crece. */
export const CapyPhotoView = ({
  children,
  content,
  bg = "var(--capy-primary-soft)",
  ink = "var(--capy-primary-ink)"
}: CapyPhotoViewProps) => {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const [state, dispatch] = useReducer(photoViewReducer, "closed");
  const [rect, setRect] = useState<Rect | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);

  const open = (e: MouseEvent) => {
    e.stopPropagation();
    const el = thumbRef.current;
    if (!el) return;
    setRect(el.getBoundingClientRect());
    setRoot(resolveSuaveRoot(el));
    dispatch("open");
  };
  const close = (e: MouseEvent) => {
    e.stopPropagation();
    dispatch("close");
  };

  // opening → open en el frame siguiente (para que la transición parta del thumbnail)
  useLayoutEffect(() => {
    if (state !== "opening") return undefined;
    const id = requestAnimationFrame(() => dispatch("ready"));
    return () => cancelAnimationFrame(id);
  }, [state]);

  // closing → closed por transitionend (onEnd) o, si no dispara (reduced-motion), por timeout
  useEffect(() => {
    if (state !== "closing") return undefined;
    const id = window.setTimeout(() => dispatch("end"), photoCloseFallbackDelay(prefersReducedMotion()));
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    if (state === "closed") {
      setRect(null);
      setRoot(null);
    }
  }, [state]);

  const viewport: Viewport =
    typeof window === "undefined"
      ? { width: 1200, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight };
  const fly = photoFlyStyle(state, rect, viewport);

  return (
    <>
      <span ref={thumbRef} onClick={open} className="capy-photo-thumb">
        {children}
      </span>
      {state !== "closed" && (
        <OverlayPortal root={root}>
          <div className={`capy-photo-overlay${state === "open" ? " is-open" : ""}`} onClick={close}>
            {/* geometría/colores dinámicos (rect del thumbnail + props): el único inline inevitable */}
            <div
              className="capy-photo-fly"
              style={{ ...fly, background: bg, color: ink }}
              onTransitionEnd={(e) => {
                if (e.target === e.currentTarget) dispatch("end");
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {content}
            </div>
          </div>
        </OverlayPortal>
      )}
    </>
  );
};

export default CapyPhotoView;
