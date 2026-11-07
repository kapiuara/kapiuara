import { useId, useRef, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { dialogNameProps, modalClasses, resolveDismiss } from "./dialogUtils";
import type { KapiModalProps } from "./KapiModal";
import {
  resolveAsideWidth,
  resolvePanelOrder,
  splitModalClasses,
  type KapiSplitModalSide
} from "./splitModalLayout";
import { usePortalRoot, useBackdropClose, useNativeDialog, useTrappedDialogWarning } from "./useNativeDialog";
import { useExitPresence } from "./useExitPresence";
import "./KapiModal.css";
import "./KapiSplitModal.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiSplitModalAside = {
  /** Controlled visibility of the aside. */
  open: boolean;
  children: ReactNode;
  title?: ReactNode;
  footer?: ReactNode;
  /** Which side of the main card the aside docks to. Default "left". */
  side?: KapiSplitModalSide | undefined;
  /** Aside width (number → px, string → any CSS length). Default 380. */
  width?: number | string | undefined;
  /**
   * X on the aside header: closes just the aside (the parent flips `open`). `closeButton` and
   * `dismissible` of the modal do not hide it: closing the aside never closes the modal.
   */
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
};

/** `close` es la X de la tarjeta principal; `closePanel`, la del panel lateral sin `closeLabel`. */
export type KapiSplitModalLabels = { close: string; closePanel: string };

export const DEFAULT_SPLIT_MODAL_LABELS: KapiSplitModalLabels = {
  close: "Cerrar",
  closePanel: "Cerrar panel"
};

export type KapiSplitModalProps = Omit<KapiModalProps, "labels"> & {
  /** Panel lateral acoplado a la tarjeta principal (visibilidad, contenido, lado y ancho). */
  aside?: KapiSplitModalAside | undefined;
  /** Textos fijos (clave `splitModal`): la X principal (sin `closeLabel`) y la del panel lateral. */
  labels?: KapiLabelsOverride<KapiSplitModalLabels> | undefined;
};

/**
 * Modal con un panel lateral opcional ("Desglose"). Con `aside` ausente o
 * `aside.open === false` es idéntico a KapiModal; con `aside.open` muestra ambas
 * tarjetas juntas, centradas, cada una con su propio scroll. El botón que abre el
 * aside lo pone el consumidor (p. ej. en `footer`). En pantallas angostas (<900px)
 * las tarjetas se apilan en columna.
 * `className`/`style`/`id` van a la tarjeta principal (como en `KapiModal`).
 */
export const KapiSplitModal = ({ open, ...props }: KapiSplitModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { present, closing } = useExitPresence(open, dialogRef);
  return present ? <SplitModalDialog {...props} dialogRef={dialogRef} closing={closing} /> : null;
};

/** Props internas de `SplitModalDialog` (no son API pública). */
type SplitModalDialogProps = Omit<KapiSplitModalProps, "open"> & {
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
  ref: cardRef,
  closeOnBackdrop: closeOnBackdropProp,
  closeOnEscape: closeOnEscapeProp,
  closeButton: closeButtonProp,
  dismissible,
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
  const dismiss = resolveDismiss({
    dismissible,
    closeOnEscape: closeOnEscapeProp,
    closeOnBackdrop: closeOnBackdropProp,
    closeButton: closeButtonProp
  });
  const { closeOnEscape, closeOnBackdrop, closeButton } = dismiss;
  const { ref, dialogProps } = useNativeDialog({
    onRequestClose: closeOnEscape ? () => onClose("escape") : undefined
  });
  const backdrop = useBackdropClose(closeOnBackdrop ? () => onClose("backdrop") : undefined);
  useTrappedDialogWarning("KapiSplitModal", dismiss, ref);
  const tx = useLabels("splitModal", DEFAULT_SPLIT_MODAL_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const root = usePortalRoot();
  if (!root) return null;

  const asideOpen = aside?.open === true;
  const side = aside?.side ?? "left";

  const main = (
    <div key="main" ref={cardRef} id={id} className={modalClasses(size, className)} style={style}>
      {hideHeader ? (
        closeButton && (
          <button
            type="button"
            className="kapi-modal__x kapi-modal__x--float"
            onClick={() => onClose("close-button")}
            aria-label={closeLabel}
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        )
      ) : (
        <div className="kapi-modal__head">
          <div>
            <div id={titleId} className="kapi-modal__title">
              {title}
            </div>
            {subtitle && <div className="kapi-modal__sub">{subtitle}</div>}
          </div>
          {closeButton && (
            <button
              type="button"
              className="kapi-modal__x"
              onClick={() => onClose("close-button")}
              aria-label={closeLabel}
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          )}
        </div>
      )}
      <div className="kapi-modal__body">{children}</div>
      {footer && <div className="kapi-modal__foot">{footer}</div>}
    </div>
  );

  const asidePanel =
    aside && asideOpen ? (
      <aside
        key="aside"
        className="kapi-splitmodal__aside"
        style={{ "--kapi-split-aside-w": resolveAsideWidth(aside.width) } as CSSProperties}
        aria-labelledby={aside.title ? asideTitleId : undefined}
      >
        {(aside.title || aside.onClose) && (
          <div className="kapi-modal__head">
            <div id={asideTitleId} className="kapi-modal__title">
              {aside.title}
            </div>
            {aside.onClose && (
              <button
                type="button"
                className="kapi-modal__x"
                onClick={aside.onClose}
                aria-label={aside.closeLabel ?? tx.closePanel}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
        <div className="kapi-modal__body">{aside.children}</div>
        {aside.footer && <div className="kapi-modal__foot">{aside.footer}</div>}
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
      className="kapi-modal-overlay kapi-modal-dialog"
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
      <div className={asideOpen ? splitModalClasses(side) : "kapi-splitmodal kapi-splitmodal--single"}>
        {panels}
      </div>
    </dialog>,
    root
  );
};
