import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject
} from "react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { KapiOverlayPortal } from "./overlayPortal";
import { useExitPresence } from "./useExitPresence";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { isOutsidePopover, type KapiPopoverAlign, type KapiPopoverSide } from "./popoverLogic";
import "./KapiPopover.css";

export type KapiPopoverProps = {
  /** Muestra u oculta el popover (controlado). */
  open: boolean;
  /** Elemento al que se ancla. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Pedido de cierre: Escape o click afuera (si están habilitados). El padre pone `open={false}`. */
  onClose: () => void;
  /** Lado preferido; da vuelta solo si no entra. Default `"bottom"`. */
  side?: KapiPopoverSide;
  /** Default `"start"`. */
  align?: KapiPopoverAlign;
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
  /** Ref al `<div>` de la superficie (el que recibe `className`). */
  ref?: Ref<HTMLDivElement> | undefined;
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
 * Popover anclado: se portalea a la raíz `.kapi` (o al `<dialog>` abierto), se posiciona con
 * `usePlacement` (motor `placePopover`) en coordenadas de viewport y se reubica con scroll, resize y
 * cambios de tamaño.
 * No maneja el foco al abrir: el contenido decide (un input lo conserva, un menú lo toma).
 */
export function KapiPopover({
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
  ref,
  closeOnEscape = true,
  closeOnOutside = true,
  restoreFocus = true,
  children
}: KapiPopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const popRefs = useMergedRefs(popRef, ref);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Montado mientras abierto o animando la salida (el CSS de `data-closing` define la duración).
  const { present, closing } = useExitPresence(open, popRef);

  useLayoutEffect(() => {
    setRoot(present ? resolveKapiRoot(anchorRef.current) : null);
  }, [present, anchorRef]);

  const { placement: place, style } = usePlacement({
    open: present,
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

  if (!present) return null;
  return (
    <KapiOverlayPortal root={root}>
      <div
        ref={popRefs}
        id={id}
        role={role}
        aria-label={ariaLabel}
        tabIndex={-1}
        className={`kapi-popover${className ? ` ${className}` : ""}`}
        data-side={place?.side ?? side}
        data-align={align}
        data-closing={closing || undefined}
        style={{ ...styleProp, ...style }}
      >
        {children}
      </div>
    </KapiOverlayPortal>
  );
}
