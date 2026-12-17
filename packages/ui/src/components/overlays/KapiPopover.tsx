import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject
} from "react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import type { KapiCloseReason } from "../closeReason";
import { usePlacement } from "../../hooks/usePlacement";
import { KapiOverlayPortal } from "./overlayPortal";
import { useExitPresence, useFrozenWhileClosing } from "./useExitPresence";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import "./scrollShade.css";
import { useDismiss } from "../../hooks/useDismiss";
import type { KapiPopoverAlign, KapiPopoverSide } from "./popoverLogic";
import "./KapiPopover.css";

export type KapiPopoverProps = {
  /** Muestra u oculta el popover (controlado). */
  open: boolean;
  /** Elemento al que se ancla. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Pedido de cierre: Escape o click afuera (si están habilitados). El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
  /** Lado preferido; da vuelta solo si no entra. Default `"bottom"`. */
  side?: KapiPopoverSide | undefined;
  /** Default `"start"`. */
  align?: KapiPopoverAlign | undefined;
  /** Separación con el ancla (px). Default `6`. */
  offset?: number | undefined;
  /** Margen mínimo al borde del viewport (px). Default `8`. */
  margin?: number | undefined;
  /** Mismo ancho mínimo que el ancla (útil para listas desplegables). */
  matchAnchorWidth?: boolean | undefined;
  /** Default `"dialog"`. */
  role?: string | undefined;
  /** Nombre accesible de la superficie. */
  "aria-label"?: string | undefined;
  /** `id` del elemento que nombra la superficie (un título visible adentro); gana sobre `aria-label`. */
  "aria-labelledby"?: string | undefined;
  /** `id` de la superficie (p. ej. para el `aria-controls` del ancla). */
  id?: string | undefined;
  /** Clase de la superficie. */
  className?: string | undefined;
  /**
   * Estilo de la superficie; la posición calculada (`top`/`left`) gana sobre él. Un `width` propio
   * se respeta salvo con `matchAnchorWidth`, donde el mínimo lo pone el ancla.
   */
  style?: CSSProperties | undefined;
  /** Ref al `<div>` de la superficie (el que recibe `className`). */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Default `true`. */
  closeOnEscape?: boolean | undefined;
  /** Pointerdown fuera del popover y del ancla. Default `true`. */
  closeOnOutside?: boolean | undefined;
  /** Al cerrar con Escape devuelve el foco al ancla. Default `true`. */
  restoreFocus?: boolean | undefined;
  /** Contenido del popover. */
  children: ReactNode;
};

/**
 * La posición calculada sin sus claves vacías. `usePlacement` devuelve `width`/`minWidth` en
 * `undefined` cuando el ancho es el del contenido; esparcidas tal cual pisaban el `width` del
 * `style` propio y lo borraban (lo encontró una app que fijaba el ancho del panel).
 */
const definedStyle = (style: CSSProperties): CSSProperties =>
  Object.fromEntries(Object.entries(style).filter(([, v]) => v !== undefined)) as CSSProperties;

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
  "aria-labelledby": ariaLabelledBy,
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
  // Señal de "sigue más abajo": el popover es a la vez el scroller y la caja con sombra, así que no
  // lleva máscara (recortaría la sombra) sino el degradé de `scrollShade.css`.
  const { ref: edgesRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const popRefs = useMergedRefs(popRef, ref, edgesRef);
  const [root, setRoot] = useState<HTMLElement | null>(null);

  // Montado mientras abierto o animando la salida (el CSS de `data-closing` define la duración).
  const { present, closing } = useExitPresence(open, popRef);
  // Saliendo dibuja lo último que mostró abierto: el padre puede haber limpiado el contenido.
  const content = useFrozenWhileClosing(children, closing);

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

  const onLayerKeyDown = useDismiss(open, {
    zones: [popRef, anchorRef],
    escape: closeOnEscape,
    outside: closeOnOutside,
    onDismiss: (reason) => {
      // `useDismiss` ya sabía si fue Escape o un clic afuera; antes se perdía acá.
      onClose?.(reason);
      if (reason === "escape" && restoreFocus) anchorRef.current?.focus();
    }
  });

  if (!present) return null;
  return (
    <KapiOverlayPortal root={root}>
      <div
        ref={popRefs}
        id={id}
        role={role}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        className={`kapi-popover kapi-shade-y${className ? ` ${className}` : ""}`}
        data-edge-start={edges.start ? "" : undefined}
        data-edge-end={edges.end ? "" : undefined}
        data-side={place?.side ?? side}
        data-align={align}
        data-closing={closing || undefined}
        style={{ ...styleProp, ...definedStyle(style) }}
        onKeyDown={onLayerKeyDown}
      >
        {content}
      </div>
    </KapiOverlayPortal>
  );
}
