import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
  type ReactNode
} from "react";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { onViewportChange } from "../../hooks/rafThrottle";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { trapTabKey } from "../../hooks/focusLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiOverlayPortal } from "./overlayPortal";
import "./KapiPhotoView.css";
import { joinClasses, type KapiRootProps } from "../rootProps";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { computedStyleOf } from "../../hooks/ownerDocument";

/** closed → opening → open → closing → closed */
export type KapiPhotoViewState = "closed" | "opening" | "open" | "closing";
export type KapiPhotoViewEvent = "open" | "ready" | "close" | "end";

/** `className`/`style`/`id` van al botón del thumbnail (el visor agrandado es portaleado). */
export type KapiPhotoViewProps = KapiRootProps<HTMLButtonElement> & {
  /** Thumbnail (el elemento que se toca y desde el que viaja el visor). */
  children: ReactNode;
  /** Lo que se muestra agrandado (iniciales o una `<img>`). */
  content: ReactNode;
  /** Fondo del visor agrandado. */
  bg?: string | undefined;
  /** Color del texto del visor agrandado. */
  ink?: string | undefined;
  /**
   * Nombre accesible del thumbnail (botón) y del visor (diálogo). Sin él, el botón se nombra por su
   * contenido (alt de la `<img>` o texto) y el visor usa `labels.viewer`.
   */
  label?: string | undefined;
  /** Textos fijos (clave `photoView`). */
  labels?: KapiLabelsOverride<KapiPhotoViewLabels> | undefined;
};

export type KapiPhotoViewLabels = { viewer: string };

export const DEFAULT_PHOTO_VIEW_LABELS: KapiPhotoViewLabels = { viewer: "Foto ampliada" };

type Rect = Pick<DOMRect, "top" | "left" | "width" | "height">;
type Viewport = { width: number; height: number };

/** Tamaño máximo del visor abierto (px). */
export const PHOTO_TARGET = 280;
const PHOTO_MARGIN = 16;
const PHOTO_TARGET_FONT = 92;
const PHOTO_TARGET_RADIUS = 24;
const THUMB_FONT_RATIO = 0.42;
/** Radio de respaldo del thumbnail cuando no se puede leer el real (círculo/píldora). */
export const PHOTO_PILL_RADIUS = 999;
/** Si `transitionend` no llega al cerrar, se completa el cierre después de este tiempo. */
export const PHOTO_CLOSE_FALLBACK_MS = 450;

/** Máquina de estados del visor. Pura: los eventos inválidos para el estado actual se ignoran. */
export const photoViewReducer = (
  state: KapiPhotoViewState,
  event: KapiPhotoViewEvent
): KapiPhotoViewState => {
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

/**
 * Radio en px de una esquina a partir del `border-radius` computado (`"12px"`, `"50%"`, `"50% 50%"`…):
 * toma el primer valor y resuelve el porcentaje contra el lado menor. Sin valor legible, `fallback`.
 */
export const parseThumbRadius = (
  value: string,
  size: Pick<DOMRect, "width" | "height">,
  fallback = PHOTO_PILL_RADIUS
): number => {
  const first = value.trim().split(/[\s/]+/)[0] ?? "";
  const n = Number.parseFloat(first);
  if (!Number.isFinite(n) || n < 0) return fallback;
  if (first.endsWith("%")) return (n / 100) * Math.min(size.width, size.height);
  return first.endsWith("px") || first === String(n) ? n : fallback;
};

/** Dos rects iguales en lo que usa el visor (evita re-renders al refrescar sin cambios). */
export const sameRect = (a: Rect | null, b: Rect | null): boolean =>
  a === b ||
  (!!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

/** Geometría del elemento que viaja: el thumbnail (cerrado/abriendo/cerrando) o el centro (abierto). */
export const photoFlyStyle = (
  state: KapiPhotoViewState,
  rect: Rect | null,
  viewport: Viewport,
  thumbRadius: number = PHOTO_PILL_RADIUS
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
    borderRadius: thumbRadius,
    fontSize: rect.height * THUMB_FONT_RATIO
  };
};

/**
 * Visor de foto/avatar con animación "que viaja" (FLIP): el thumbnail vuela al centro y crece.
 * El thumbnail es un botón; el visor es un diálogo modal (foco adentro, Tab atrapado, Escape o click
 * cierran) y al cerrar el foco vuelve al thumbnail.
 */
export const KapiPhotoView = ({
  children,
  content,
  bg = "var(--kapi-primary-soft)",
  ink = "var(--kapi-primary-ink)",
  label,
  labels,
  className,
  style,
  id,
  ref
}: KapiPhotoViewProps) => {
  const tx = useLabels("photoView", DEFAULT_PHOTO_VIEW_LABELS, labels);
  const thumbRef = useRef<HTMLButtonElement>(null);
  const thumbRefs = useMergedRefs(thumbRef, ref);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpened = useRef(false);
  const [state, dispatch] = useReducer(photoViewReducer, "closed");
  const [rect, setRect] = useState<Rect | null>(null);
  const [thumbRadius, setThumbRadius] = useState(PHOTO_PILL_RADIUS);
  const [root, setRoot] = useState<HTMLElement | null>(null);

  const open = (e: SyntheticEvent) => {
    e.stopPropagation();
    const el = thumbRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRect(r);
    // Lo que se ve es el contenido del thumbnail (el botón sólo trae un radio de píldora por CSS).
    const visual = el.firstElementChild ?? el;
    setThumbRadius(parseThumbRadius(computedStyleOf(visual).borderRadius, r));
    setRoot(resolveKapiRoot(el));
    dispatch("open");
  };
  const close = (e: SyntheticEvent) => {
    e.stopPropagation();
    dispatch("close");
  };

  // opening → open en el frame siguiente (para que la transición parta del thumbnail)
  useLayoutEffect(() => {
    if (state !== "opening") return undefined;
    const id = requestAnimationFrame(() => dispatch("ready"));
    return () => cancelAnimationFrame(id);
  }, [state]);

  // Mientras el visor existe, el rect del thumbnail se refresca con scroll/resize (un cálculo por
  // frame): si no, el vuelo de cierre iría a donde el thumbnail estaba al abrir.
  const isClosed = state === "closed";
  useEffect(() => {
    if (isClosed) return undefined;
    return onViewportChange(() => {
      const el = thumbRef.current;
      if (!el) return;
      const next = el.getBoundingClientRect();
      setRect((prev) => (sameRect(prev, next) ? prev : next));
    });
  }, [isClosed]);

  // closing → closed por transitionend (onEnd) o, si no dispara (reduced-motion), por timeout
  useEffect(() => {
    if (state !== "closing") return undefined;
    const id = window.setTimeout(
      () => dispatch("end"),
      photoCloseFallbackDelay(prefersReducedMotion(thumbRef.current))
    );
    return () => window.clearTimeout(id);
  }, [state]);

  // Layout effect: el foco vuelve en el mismo commit que desmonta el visor (sin un frame en <body>).
  useLayoutEffect(() => {
    if (state === "closed") {
      setRect(null);
      setRoot(null);
      // Devolver el foco al thumbnail sólo tras un cierre (no en el montaje inicial).
      if (wasOpened.current) thumbRef.current?.focus();
      wasOpened.current = false;
    } else if (state === "opening") {
      wasOpened.current = true;
      dialogRef.current?.focus();
    }
  }, [state]);

  const viewport: Viewport =
    typeof window === "undefined"
      ? { width: 1200, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight };
  const fly = photoFlyStyle(state, rect, viewport, thumbRadius);

  return (
    <>
      <button
        ref={thumbRefs}
        type="button"
        onClick={open}
        id={id}
        className={joinClasses("kapi-photo-thumb", className)}
        style={style}
        aria-label={label}
        aria-haspopup="dialog"
      >
        {children}
      </button>
      {state !== "closed" && (
        <KapiOverlayPortal root={root}>
          <div
            ref={dialogRef}
            className={`kapi-photo-overlay${state === "open" ? " is-open" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={label ?? tx.viewer}
            tabIndex={-1}
            onClick={close}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                close(e);
              } else trapTabKey(e, dialogRef.current);
            }}
          >
            {/* geometría/colores dinámicos (rect del thumbnail + props): el único inline inevitable */}
            <div
              className="kapi-photo-fly"
              style={{ ...fly, background: bg, color: ink }}
              onTransitionEnd={(e) => {
                if (e.target === e.currentTarget) dispatch("end");
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {content}
            </div>
          </div>
        </KapiOverlayPortal>
      )}
    </>
  );
};
