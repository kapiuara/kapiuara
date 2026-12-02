import { useId, useRef, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { dialogNameProps, modalClasses, resolveDismiss, toCssWidth } from "./dialogUtils";
import type { KapiModalProps } from "./KapiModal";
import {
  resolveAsideWidth,
  resolvePanelOrder,
  splitModalClasses,
  type KapiSplitModalSide
} from "./splitModalLayout";
import { usePortalRoot, useBackdropClose, useNativeDialog, useTrappedDialogWarning } from "./useNativeDialog";
import { useExitPresence, useFrozenWhileClosing } from "./useExitPresence";
import type { KapiWidth } from "../scaleLogic";
import "./KapiModal.css";
import "./KapiSplitModal.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { SPLIT_MODAL_SLOTS as SLOTS } from "./splitModalSlots";

/**
 * Partes de `KapiSplitModal` que acepta `classNames`: `overlay` (el `<dialog>`), `split` (la fila),
 * `root` (la tarjeta principal), `header`, `title`, `subtitle`, `close`, `body`, `footer` y las del
 * panel lateral (`aside`, `asideHeader`, `asideTitle`, `asideClose`, `asideBody`, `asideFooter`).
 */
export type KapiSplitModalClassNames = KapiClassNames<"splitModal">;

export type KapiSplitModalAside = {
  /** Controlled visibility of the aside. */
  open: boolean;
  children: ReactNode;
  title?: ReactNode;
  footer?: ReactNode;
  /** Which side of the main card the aside docks to. Default "left". */
  side?: KapiSplitModalSide | undefined;
  /** Aside width: a name of the scale (`sm` … `xl`, `full`), number → px, string → any CSS length. Default 380. */
  width?: KapiWidth | undefined;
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

// `classNames` se omite del tipo heredado: el de `KapiModal` nombra las partes de `modal` y este componente
// ignoraba la prop sin avisar (el tipo la aceptaba y no hacía nada). Acá va el propio, con sus partes.
export type KapiSplitModalProps = Omit<KapiModalProps, "labels" | "classNames"> & {
  /** Clases por parte: `classNames={{ aside: "mi-lateral" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiSplitModalClassNames | undefined;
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
  // Saliendo dibuja lo último que mostró abierto: el padre puede haber limpiado el contenido.
  const shown = useFrozenWhileClosing(props, closing);
  return present ? <SplitModalDialog {...shown} dialogRef={dialogRef} closing={closing} /> : null;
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
  width,
  hideHeader = false,
  className = "",
  style: styleProp,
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
  classNames,
  dialogRef,
  closing
}: SplitModalDialogProps) => {
  // `width` pisa el ancho del paso de `size` (como en KapiModal); el `style` del consumidor gana igual.
  const style = width === undefined ? styleProp : { width: toCssWidth(width, ""), ...styleProp };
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
    <div
      key="main"
      ref={cardRef}
      id={id}
      {...slot(SLOTS, "root", classNames, modalClasses(size, className))}
      style={style}
    >
      {hideHeader ? (
        closeButton && (
          <button
            type="button"
            {...slot(SLOTS, "close", classNames, "kapi-modal__x--float")}
            onClick={() => onClose("close-button")}
            aria-label={closeLabel}
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        )
      ) : (
        <div {...slot(SLOTS, "header", classNames)}>
          <div>
            <div id={titleId} {...slot(SLOTS, "title", classNames)}>
              {title}
            </div>
            {subtitle && <div {...slot(SLOTS, "subtitle", classNames)}>{subtitle}</div>}
          </div>
          {closeButton && (
            <button
              type="button"
              {...slot(SLOTS, "close", classNames)}
              onClick={() => onClose("close-button")}
              aria-label={closeLabel}
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          )}
        </div>
      )}
      <div {...slot(SLOTS, "body", classNames)}>{children}</div>
      {footer && <div {...slot(SLOTS, "footer", classNames)}>{footer}</div>}
    </div>
  );

  const asidePanel =
    aside && asideOpen ? (
      <aside
        key="aside"
        {...slot(SLOTS, "aside", classNames)}
        style={{ "--kapi-split-aside-w": resolveAsideWidth(aside.width) } as CSSProperties}
        aria-labelledby={aside.title ? asideTitleId : undefined}
      >
        {(aside.title || aside.onClose) && (
          <div {...slot(SLOTS, "asideHeader", classNames)}>
            <div id={asideTitleId} {...slot(SLOTS, "asideTitle", classNames)}>
              {aside.title}
            </div>
            {aside.onClose && (
              <button
                type="button"
                {...slot(SLOTS, "asideClose", classNames)}
                onClick={aside.onClose}
                aria-label={aside.closeLabel ?? tx.closePanel}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
        <div {...slot(SLOTS, "asideBody", classNames)}>{aside.children}</div>
        {aside.footer && <div {...slot(SLOTS, "asideFooter", classNames)}>{aside.footer}</div>}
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
      {...slot(SLOTS, "overlay", classNames, "kapi-modal-dialog")}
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
        {...slot(
          SLOTS,
          "split",
          classNames,
          asideOpen ? splitModalClasses(side) : "kapi-splitmodal kapi-splitmodal--single"
        )}
      >
        {panels}
      </div>
    </dialog>,
    root
  );
};
