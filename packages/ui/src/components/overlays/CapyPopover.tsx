import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject
} from "react";
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import { OverlayPortal } from "./overlayPortal";
import {
  isOutsidePopover,
  placePopover,
  type PopoverAlign,
  type PopoverPlacement,
  type PopoverSide
} from "./popoverLogic";
import "./CapyPopover.css";

export type CapyPopoverProps = {
  open: boolean;
  /** Elemento al que se ancla. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Escape, click afuera (si están habilitados). */
  onClose?: () => void;
  /** Lado preferido; da vuelta solo si no entra. Default `"bottom"`. */
  side?: PopoverSide;
  /** Default `"start"`. */
  align?: PopoverAlign;
  /** Separación con el ancla (px). Default `6`. */
  offset?: number;
  /** Margen mínimo al borde del viewport (px). Default `8`. */
  margin?: number;
  /** Mismo ancho mínimo que el ancla (útil para listas desplegables). */
  matchAnchorWidth?: boolean;
  /** Default `"dialog"`. */
  role?: string;
  "aria-label"?: string;
  id?: string;
  className?: string;
  /** Default `true`. */
  closeOnEscape?: boolean;
  /** Pointerdown fuera del popover y del ancla. Default `true`. */
  closeOnOutside?: boolean;
  /** Al cerrar con Escape devuelve el foco al ancla. Default `true`. */
  restoreFocus?: boolean;
  children: ReactNode;
};

/**
 * Popover anclado: se portalea a la raíz `.capy-suave` (o al `<dialog>` abierto), se posiciona con
 * `placePopover` en coordenadas de viewport y se reubica con scroll, resize y cambios de tamaño.
 * No maneja el foco al abrir: el contenido decide (un input lo conserva, un menú lo toma).
 */
export function CapyPopover({
  open,
  anchorRef,
  onClose,
  side = "bottom",
  align = "start",
  offset = 6,
  margin = 8,
  matchAnchorWidth = false,
  role = "dialog",
  "aria-label": ariaLabel,
  id,
  className = "",
  closeOnEscape = true,
  closeOnOutside = true,
  restoreFocus = true,
  children
}: CapyPopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [place, setPlace] = useState<(PopoverPlacement & { minWidth?: number }) | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    setRoot(open ? resolveSuaveRoot(anchorRef.current) : null);
  }, [open, anchorRef]);

  const measure = useCallback(() => {
    const anchor = anchorRef.current;
    const pop = popRef.current;
    if (!anchor || !pop) return;
    const r = anchor.getBoundingClientRect();
    const next = placePopover(
      r,
      { width: Math.max(pop.offsetWidth, matchAnchorWidth ? r.width : 0), height: pop.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      { side, align, offset, margin }
    );
    setPlace((prev) =>
      prev &&
      prev.top === next.top &&
      prev.left === next.left &&
      prev.side === next.side &&
      prev.minWidth === (matchAnchorWidth ? r.width : undefined)
        ? prev
        : { ...next, minWidth: matchAnchorWidth ? r.width : undefined }
    );
  }, [anchorRef, side, align, offset, margin, matchAnchorWidth]);

  useLayoutEffect(() => {
    if (!open || !root) {
      setPlace(null);
      return;
    }
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
    if (popRef.current) ro?.observe(popRef.current);
    if (anchorRef.current) ro?.observe(anchorRef.current);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [open, root, measure, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (!closeOnEscape || e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      onCloseRef.current?.();
      if (restoreFocus) anchorRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (closeOnOutside && isOutsidePopover(e.target, [popRef.current, anchorRef.current]))
        onCloseRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open, closeOnEscape, closeOnOutside, restoreFocus, anchorRef]);

  if (!open) return null;
  const style: CSSProperties = {
    top: place?.top ?? 0,
    left: place?.left ?? 0,
    minWidth: place?.minWidth,
    visibility: place ? undefined : "hidden"
  };
  return (
    <OverlayPortal root={root}>
      <div
        ref={popRef}
        id={id}
        role={role}
        aria-label={ariaLabel}
        tabIndex={-1}
        className={`capy-popover${className ? ` ${className}` : ""}`}
        data-side={place?.side ?? side}
        data-align={align}
        style={style}
      >
        {children}
      </div>
    </OverlayPortal>
  );
}

export default CapyPopover;
