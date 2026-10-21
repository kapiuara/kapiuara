import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject
} from "react";
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { CapyOverlayPortal } from "./overlayPortal";
import { isOutsidePopover, type CapyPopoverAlign, type CapyPopoverSide } from "./popoverLogic";
import "./CapyPopover.css";

export type CapyPopoverProps = {
  /** Muestra u oculta el popover (controlado). */
  open: boolean;
  /** Elemento al que se ancla. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Pedido de cierre: Escape o click afuera (si están habilitados). El padre pone `open={false}`. */
  onClose: () => void;
  /** Lado preferido; da vuelta solo si no entra. Default `"bottom"`. */
  side?: CapyPopoverSide;
  /** Default `"start"`. */
  align?: CapyPopoverAlign;
  /** Separación con el ancla (px). Default `6`. */
  offset?: number;
  /** Margen mínimo al borde del viewport (px). Default `8`. */
  margin?: number;
  /** Mismo ancho mínimo que el ancla (útil para listas desplegables). */
  matchAnchorWidth?: boolean;
  /** Default `"dialog"`. */
  role?: string;
  /** Nombre accesible de la superficie. */
  "aria-label"?: string;
  /** `id` de la superficie (p. ej. para el `aria-controls` del ancla). */
  id?: string;
  /** Clase de la superficie. */
  className?: string;
  /** Estilo de la superficie; la posición calculada (`top`/`left`/ancho) gana sobre él. */
  style?: CSSProperties;
  /** Default `true`. */
  closeOnEscape?: boolean;
  /** Pointerdown fuera del popover y del ancla. Default `true`. */
  closeOnOutside?: boolean;
  /** Al cerrar con Escape devuelve el foco al ancla. Default `true`. */
  restoreFocus?: boolean;
  /** Contenido del popover. */
  children: ReactNode;
};

/**
 * Popover anclado: se portalea a la raíz `.capy-suave` (o al `<dialog>` abierto), se posiciona con
 * `usePlacement` (motor `placePopover`) en coordenadas de viewport y se reubica con scroll, resize y
 * cambios de tamaño.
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
  style: styleProp,
  closeOnEscape = true,
  closeOnOutside = true,
  restoreFocus = true,
  children
}: CapyPopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    setRoot(open ? resolveSuaveRoot(anchorRef.current) : null);
  }, [open, anchorRef]);

  const { placement: place, style } = usePlacement({
    open,
    enabled: !!root,
    anchor: anchorRef,
    floatingRef: popRef,
    side,
    align,
    offset,
    margin,
    width: matchAnchorWidth ? "min-anchor" : "content"
  });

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
  return (
    <CapyOverlayPortal root={root}>
      <div
        ref={popRef}
        id={id}
        role={role}
        aria-label={ariaLabel}
        tabIndex={-1}
        className={`capy-popover${className ? ` ${className}` : ""}`}
        data-side={place?.side ?? side}
        data-align={align}
        style={{ ...styleProp, ...style }}
      >
        {children}
      </div>
    </CapyOverlayPortal>
  );
}
