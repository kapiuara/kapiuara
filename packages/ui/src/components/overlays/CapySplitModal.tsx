import { useId, useRef, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { dialogNameProps, modalClasses } from "./dialogUtils";
import type { CapyModalProps } from "./CapyModal";
import {
  resolveAsideWidth,
  resolvePanelOrder,
  splitModalClasses,
  type CapySplitModalSide
} from "./splitModalLayout";
import { getPortalRoot, useBackdropClose, useNativeDialog } from "./useNativeDialog";
import { useExitPresence } from "./useExitPresence";
import "./CapyModal.css";
import "./CapySplitModal.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapySplitModalAside = {
  /** Controlled visibility of the aside. */
  open: boolean;
  children: ReactNode;
  title?: ReactNode;
  footer?: ReactNode;
  /** Which side of the main card the aside docks to. Default "left". */
  side?: CapySplitModalSide;
  /** Aside width (number → px, string → any CSS length). Default 380. */
  width?: number | string;
  /** X on the aside header: closes just the aside (the parent flips `open`). */
  onClose?: () => void;
  closeLabel?: string;
};

/** `close` es la X de la tarjeta principal; `closePanel`, la del panel lateral sin `closeLabel`. */
export type CapySplitModalLabels = { close: string; closePanel: string };

export const DEFAULT_SPLIT_MODAL_LABELS: CapySplitModalLabels = {
  close: "Cerrar",
  closePanel: "Cerrar panel"
};

export type CapySplitModalProps = Omit<CapyModalProps, "labels"> & {
  /** Panel lateral acoplado a la tarjeta principal (visibilidad, contenido, lado y ancho). */
  aside?: CapySplitModalAside;
  /** Textos fijos (clave `splitModal`): la X principal (sin `closeLabel`) y la del panel lateral. */
  labels?: CapyLabelsOverride<CapySplitModalLabels> | undefined;
};

/**
 * Modal Suave con un panel lateral opcional ("Desglose"). Con `aside` ausente o
 * `aside.open === false` es idéntico a CapyModal; con `aside.open` muestra ambas
 * tarjetas juntas, centradas, cada una con su propio scroll. El botón que abre el
 * aside lo pone el consumidor (p. ej. en `footer`). En pantallas angostas (<900px)
 * las tarjetas se apilan en columna.
 * `className`/`style`/`id` van a la tarjeta principal (como en `CapyModal`).
 */
export const CapySplitModal = ({ open, ...props }: CapySplitModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { present, closing } = useExitPresence(open, dialogRef);
  return present ? <SplitModalDialog {...props} dialogRef={dialogRef} closing={closing} /> : null;
};

/** Props internas de `SplitModalDialog` (no son API pública). */
type SplitModalDialogProps = Omit<CapySplitModalProps, "open"> & {
  dialogRef: RefObject<HTMLDialogElement | null>;
  closing: boolean;
};

const noop = () => {};

const SplitModalDialog = ({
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
  aside,
  dialogRef,
  closing
}: SplitModalDialogProps) => {
  // Saliendo ya no hay nada que cerrar: Escape, fondo y botones no vuelven a avisar al padre.
  const onClose = closing ? noop : onCloseProp;
  const titleId = useId();
  const asideTitleId = useId();
  const { ref, dialogProps } = useNativeDialog({ onRequestClose: closeOnEscape ? onClose : undefined });
  const backdrop = useBackdropClose(closeOnBackdrop ? onClose : undefined);
  const tx = useLabels("splitModal", DEFAULT_SPLIT_MODAL_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const root = getPortalRoot();
  if (!root) return null;

  const asideOpen = aside?.open === true;
  const side = aside?.side ?? "left";

  const main = (
    <div key="main" id={id} className={modalClasses(size, className)} style={style}>
      {hideHeader ? (
        <button
          type="button"
          className="capy-modal__x capy-modal__x--float"
          onClick={onClose}
          aria-label={closeLabel}
        >
          <X size={17} strokeWidth={2.2} />
        </button>
      ) : (
        <div className="capy-modal__head">
          <div>
            <div id={titleId} className="capy-modal__title">
              {title}
            </div>
            {subtitle && <div className="capy-modal__sub">{subtitle}</div>}
          </div>
          <button type="button" className="capy-modal__x" onClick={onClose} aria-label={closeLabel}>
            <X size={17} strokeWidth={2.2} />
          </button>
        </div>
      )}
      <div className="capy-modal__body">{children}</div>
      {footer && <div className="capy-modal__foot">{footer}</div>}
    </div>
  );

  const asidePanel =
    aside && asideOpen ? (
      <aside
        key="aside"
        className="capy-splitmodal__aside"
        style={{ "--capy-split-aside-w": resolveAsideWidth(aside.width) } as CSSProperties}
        aria-labelledby={aside.title ? asideTitleId : undefined}
      >
        {(aside.title || aside.onClose) && (
          <div className="capy-modal__head">
            <div id={asideTitleId} className="capy-modal__title">
              {aside.title}
            </div>
            {aside.onClose && (
              <button
                type="button"
                className="capy-modal__x"
                onClick={aside.onClose}
                aria-label={aside.closeLabel ?? tx.closePanel}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
        <div className="capy-modal__body">{aside.children}</div>
        {aside.footer && <div className="capy-modal__foot">{aside.footer}</div>}
      </aside>
    ) : null;

  // The main card keeps a stable key and position in the tree, so toggling the
  // aside never remounts it (form state in `children` survives).
  const panels = resolvePanelOrder(side)
    .map((p) => (p === "main" ? main : asidePanel))
    .filter((p): p is ReactElement => p !== null);

  return createPortal(
    <dialog
      ref={(node) => {
        ref.current = node;
        dialogRef.current = node;
      }}
      className="capy-modal-overlay capy-modal-dialog"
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
      <div className={asideOpen ? splitModalClasses(side) : "capy-splitmodal capy-splitmodal--single"}>
        {panels}
      </div>
    </dialog>,
    root
  );
};
