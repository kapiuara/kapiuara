import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { originWithinCard, type GrowOrigin } from "../../hooks/growOriginLogic";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { dialogNameProps, modalClasses, type KapiuaraModalSize } from "./dialogUtils";
import { getPortalRoot, useBackdropClose, useNativeDialog } from "./useNativeDialog";
import { useExitPresence } from "./useExitPresence";
import "./KapiuaraModal.css";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type { KapiuaraModalSize } from "./dialogUtils";

export type KapiuaraModalLabels = { close: string };

export const DEFAULT_MODAL_LABELS: KapiuaraModalLabels = { close: "Cerrar" };

export type KapiuaraModalProps = {
  /** Muestra u oculta el modal (controlado). Con `false` anima la salida y se desmonta. */
  open: boolean;
  /** Título del header (también nombra al diálogo para lectores de pantalla). */
  title?: ReactNode | undefined;
  /** Texto secundario bajo el título. */
  subtitle?: ReactNode | undefined;
  /** Pedido de cierre (X, click en el fondo, Escape). El padre pone `open={false}`. */
  onClose: () => void;
  /** Contenido del cuerpo (con scroll propio). */
  children?: ReactNode | undefined;
  /** Zona fija inferior (botones). */
  footer?: ReactNode | undefined;
  /** Ancho: sm 460 · md 760 (default) · lg 980 · full pantalla completa. */
  size?: KapiuaraModalSize | undefined;
  /** Sin header: queda sólo la X flotante (usado por KapiuaraConfirm). */
  hideHeader?: boolean | undefined;
  /** Clase de la tarjeta del modal. */
  className?: string | undefined;
  /** Estilo de la tarjeta del modal. */
  style?: CSSProperties | undefined;
  /** id de la tarjeta del modal. */
  id?: string | undefined;
  /** Click en el fondo cierra. Default true. */
  closeOnBackdrop?: boolean | undefined;
  /** Escape cierra. Default true. */
  closeOnEscape?: boolean | undefined;
  /** Nombre accesible de la X. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string | undefined;
  /** Textos fijos (clave `modal`). */
  labels?: KapiuaraLabelsOverride<KapiuaraModalLabels> | undefined;
  /** Nombre accesible del diálogo; gana sobre el título (default: el header, o `title` string sin header). */
  "aria-label"?: string | undefined;
  /** id de un elemento que nombra al diálogo; gana sobre `aria-label` y el título. */
  "aria-labelledby"?: string | undefined;
  /**
   * Centro (coordenadas de viewport) del botón que abrió el modal, p. ej. de `useGrowOrigin()`.
   * Con valor, la tarjeta crece desde ahí; sin valor (o con reduced-motion) no cambia nada.
   */
  growFrom?: GrowOrigin | null | undefined;
};

/**
 * Modal genérico Suave sobre `<dialog>` nativo (`showModal()`): focus trap,
 * Escape, `inert` del fondo y restauración de foco gratis, más bloqueo de scroll
 * del body. Controlado con `open` + `onClose`, dentro de `.kapiuara-suave`; cada apertura
 * monta el diálogo de cero (foco inicial, estado interno).
 * Al cerrar anima la salida (la duración sale del CSS, `useExitPresence`) y luego se desmonta; sin
 * movimiento (reduced-motion) se desmonta de inmediato.
 * Zonas: head fijo · body con scroll · footer fijo.
 */
export const KapiuaraModal = ({ open, ...props }: KapiuaraModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { present, closing } = useExitPresence(open, dialogRef);
  return present ? <ModalDialog {...props} dialogRef={dialogRef} closing={closing} /> : null;
};

/** Props internas de `ModalDialog` (no son API pública). */
type ModalDialogProps = Omit<KapiuaraModalProps, "open"> & {
  dialogRef: RefObject<HTMLDialogElement | null>;
  closing: boolean;
};

const noop = () => {};

const ModalDialog = ({
  title,
  subtitle,
  onClose: onCloseProp,
  children,
  footer,
  size = "md",
  hideHeader = false,
  className = "",
  style,
  id,
  closeOnBackdrop = true,
  closeOnEscape = true,
  closeLabel: closeLabelProp,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  growFrom,
  dialogRef,
  closing
}: ModalDialogProps) => {
  // Saliendo ya no hay nada que cerrar: Escape, fondo y botones no vuelven a avisar al padre.
  const onClose = closing ? noop : onCloseProp;
  const titleId = useId();
  const tx = useLabels("modal", DEFAULT_MODAL_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const cardRef = useRef<HTMLDivElement>(null);
  const [grow, setGrow] = useState<{ x: number; y: number } | null>(null);
  const { ref, dialogProps } = useNativeDialog({ onRequestClose: closeOnEscape ? onClose : undefined });
  const backdrop = useBackdropClose(closeOnBackdrop ? onClose : undefined);

  // "Crecer desde el botón": se mide la tarjeta (ya abierta por useNativeDialog, que
  // corre antes) y se fija el origen del transform en coordenadas locales.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!growFrom || !card || prefersReducedMotion(card)) {
      setGrow(null);
      return;
    }
    const rect = card.getBoundingClientRect();
    // El tamaño sin escalar viene de offset*; el centro de la tarjeta no cambia con el scale.
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setGrow(originWithinCard(growFrom, { left: cx - width / 2, top: cy - height / 2, width, height }));
  }, [growFrom]);

  const root = getPortalRoot();
  if (!root) return null;

  return createPortal(
    <dialog
      ref={(node) => {
        ref.current = node;
        dialogRef.current = node;
      }}
      className="kapiuara-modal-overlay kapiuara-modal-dialog"
      data-closing={closing || undefined}
      aria-modal="true"
      {...dialogNameProps({
        titleId,
        title,
        hideHeader,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy
      })}
      {...dialogProps}
      {...backdrop}
    >
      <div
        ref={cardRef}
        id={id}
        className={`${modalClasses(size, className)}${grow ? " kapiuara-modal--grow" : ""}`}
        style={
          grow
            ? ({
                ...style,
                "--kapiuara-grow-x": `${grow.x}px`,
                "--kapiuara-grow-y": `${grow.y}px`
              } as CSSProperties)
            : style
        }
      >
        {hideHeader ? (
          <button
            type="button"
            className="kapiuara-modal__x kapiuara-modal__x--float"
            onClick={onClose}
            aria-label={closeLabel}
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        ) : (
          <div className="kapiuara-modal__head">
            <div>
              <div id={titleId} className="kapiuara-modal__title">
                {title}
              </div>
              {subtitle && <div className="kapiuara-modal__sub">{subtitle}</div>}
            </div>
            <button type="button" className="kapiuara-modal__x" onClick={onClose} aria-label={closeLabel}>
              <X size={17} strokeWidth={2.2} />
            </button>
          </div>
        )}
        <div className="kapiuara-modal__body">{children}</div>
        {footer && <div className="kapiuara-modal__foot">{footer}</div>}
      </div>
    </dialog>,
    root
  );
};
