import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject
} from "react";
import type { KapiCloseReason } from "../closeReason";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { originWithinCard, type GrowOrigin } from "../../hooks/growOriginLogic";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { dialogNameProps, modalClasses, resolveDismiss, toCssWidth, type KapiModalSize } from "./dialogUtils";
import type { KapiWidth } from "../scaleLogic";
import { usePortalRoot, useBackdropClose, useNativeDialog, useTrappedDialogWarning } from "./useNativeDialog";
import { useExitPresence, useFrozenWhileClosing } from "./useExitPresence";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import "./KapiModal.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { MODAL_SLOTS } from "./modalSlots";

export type { KapiModalSize } from "./dialogUtils";

/** Partes de `KapiModal` que acepta `classNames`: `overlay`, `root` (la tarjeta), `header`, `title`, `subtitle`, `close`, `body`, `footer`. */
export type KapiModalClassNames = KapiClassNames<"modal">;

export type KapiModalLabels = { close: string };

export const DEFAULT_MODAL_LABELS: KapiModalLabels = { close: "Cerrar" };

export type KapiModalProps = {
  /** Muestra u oculta el modal (controlado). Con `false` anima la salida y se desmonta. */
  open: boolean;
  /** Título del header (también nombra al diálogo para lectores de pantalla). */
  title?: ReactNode | undefined;
  /** Texto secundario bajo el título. */
  subtitle?: ReactNode | undefined;
  /** Pedido de cierre (X, click en el fondo, Escape). El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
  /** Contenido del cuerpo (con scroll propio). */
  children?: ReactNode | undefined;
  /** Zona fija inferior (botones). */
  footer?: ReactNode | undefined;
  /** Ancho: sm 460 · md 760 (default) · lg 980 · full pantalla completa. */
  size?: KapiModalSize | undefined;
  /**
   * Ancho de la tarjeta con la escala compartida de anchos: `sm` 640 · `md` 880 · `lg` 1180 · `xl` 1440
   * (`--kapi-width-*`), `full` (todo el ancho disponible), un número (px) o un largo CSS. Gana sobre el
   * ancho de `size`; `style.width` le gana a los dos.
   */
  width?: KapiWidth | undefined;
  /** Sin header: queda sólo la X flotante (usado por KapiConfirm). */
  hideHeader?: boolean | undefined;
  /** Clase de la tarjeta del modal. */
  className?: string | undefined;
  /**
   * Clases por parte: `classNames={{ header: "mi-header", footer: "mi-pie" }}`. Se suman a las propias,
   * sin reemplazarlas. `root` es la tarjeta (lo mismo que `className`) y `overlay` el `<dialog>` con el
   * fondo. Cada parte además lleva `data-slot="modal-<parte>"`.
   */
  classNames?: KapiModalClassNames | undefined;
  /** Estilo de la tarjeta del modal. */
  style?: CSSProperties | undefined;
  /** id de la tarjeta del modal. */
  id?: string | undefined;
  /** Ref a la tarjeta del modal (el `<div>` que recibe `className`), no al `<dialog>`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Click en el fondo cierra. Default true (o el de `dismissible`). */
  closeOnBackdrop?: boolean | undefined;
  /** Escape cierra. Default true (o el de `dismissible`). */
  closeOnEscape?: boolean | undefined;
  /** Muestra la X de cerrar. Con `false`, junto con `closeOnEscape={false}` y `closeOnBackdrop={false}`, solo cierran los botones propios. Default true. */
  closeButton?: boolean | undefined;
  /**
   * `false` = bloqueante: apaga Escape, el click en el fondo y la X de una vez. Cada prop explícita
   * (`closeOnEscape`, `closeOnBackdrop`, `closeButton`) gana. Default true.
   */
  dismissible?: boolean | undefined;
  /** Nombre accesible de la X. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string | undefined;
  /** Textos fijos (clave `modal`). */
  labels?: KapiLabelsOverride<KapiModalLabels> | undefined;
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
 * Modal genérico sobre `<dialog>` nativo (`showModal()`): focus trap,
 * Escape, `inert` del fondo y restauración de foco gratis, más bloqueo de scroll
 * del body. Controlado con `open` + `onClose`, dentro de `.kapi`; cada apertura
 * monta el diálogo de cero (foco inicial, estado interno).
 * Al cerrar anima la salida (la duración sale del CSS, `useExitPresence`) y luego se desmonta; sin
 * movimiento (reduced-motion) se desmonta de inmediato.
 * Zonas: head fijo · body con scroll · footer fijo.
 */
export const KapiModal = ({ open, ...props }: KapiModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { present, closing } = useExitPresence(open, dialogRef);
  // Saliendo dibuja lo último que mostró abierto: el padre puede haber limpiado el contenido.
  const shown = useFrozenWhileClosing(props, closing);
  return present ? <ModalDialog {...shown} dialogRef={dialogRef} closing={closing} /> : null;
};

/** Props internas de `ModalDialog` (no son API pública). */
type ModalDialogProps = Omit<KapiModalProps, "open"> & {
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
  width,
  hideHeader = false,
  className = "",
  classNames,
  style: styleProp,
  id,
  ref: cardRefProp,
  closeOnBackdrop: closeOnBackdropProp,
  closeOnEscape: closeOnEscapeProp,
  closeButton: closeButtonProp,
  dismissible,
  closeLabel: closeLabelProp,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  growFrom,
  dialogRef,
  closing
}: ModalDialogProps) => {
  // `width` pisa el ancho del paso de `size`; el `style` del consumidor gana igual.
  const style = width === undefined ? styleProp : { width: toCssWidth(width, ""), ...styleProp };
  // Saliendo ya no hay nada que cerrar: Escape, fondo y botones no vuelven a avisar al padre.
  const onClose = closing ? noop : onCloseProp;
  const titleId = useId();
  const tx = useLabels("modal", DEFAULT_MODAL_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const cardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useMergedRefs(cardRef, cardRefProp);
  // Señal de "sigue más abajo" en el cuerpo: el mismo motor y fade que las demás zonas con scroll.
  const { ref: bodyRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const [grow, setGrow] = useState<{ x: number; y: number } | null>(null);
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
  useTrappedDialogWarning("KapiModal", dismiss, cardRef);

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

  const root = usePortalRoot();
  if (!root) return null;

  return createPortal(
    <dialog
      ref={(node) => {
        ref.current = node;
        dialogRef.current = node;
      }}
      {...slot(MODAL_SLOTS, "overlay", classNames, "kapi-modal-dialog")}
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
        ref={cardRefs}
        id={id}
        {...slot(
          MODAL_SLOTS,
          "root",
          classNames,
          `${modalClasses(size, className)}${grow ? " kapi-modal--grow" : ""}`
        )}
        style={
          grow
            ? ({
                ...style,
                "--kapi-grow-x": `${grow.x}px`,
                "--kapi-grow-y": `${grow.y}px`
              } as CSSProperties)
            : style
        }
      >
        {hideHeader ? (
          closeButton && (
            <button
              type="button"
              {...slot(MODAL_SLOTS, "close", classNames, "kapi-modal__x--float")}
              onClick={() => onClose("close-button")}
              aria-label={closeLabel}
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          )
        ) : (
          <div {...slot(MODAL_SLOTS, "header", classNames)}>
            <div>
              <div id={titleId} {...slot(MODAL_SLOTS, "title", classNames)}>
                {title}
              </div>
              {subtitle && <div {...slot(MODAL_SLOTS, "subtitle", classNames)}>{subtitle}</div>}
            </div>
            {closeButton && (
              <button
                type="button"
                {...slot(MODAL_SLOTS, "close", classNames)}
                onClick={() => onClose("close-button")}
                aria-label={closeLabel}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
        <div
          ref={bodyRef}
          {...slot(MODAL_SLOTS, "body", classNames, "kapi-fade-y")}
          /* Una región que scrollea sin nada enfocable adentro no la puede recorrer un teclado, y
             axe lo marca como serio (`scrollable-region-focusable`). Es el mismo motivo por el que
             el cuerpo de `KapiTable` y el de `KapiScrollArea` llevan `tabIndex`. Va sólo cuando
             scrollea de verdad —`edges` es falso en los dos lados sin desborde— para no sumar una
             parada de tabulación que no hace nada. */
          tabIndex={edges.start || edges.end ? 0 : undefined}
          data-edge-start={edges.start ? "" : undefined}
          data-edge-end={edges.end ? "" : undefined}
        >
          {children}
        </div>
        {footer && <div {...slot(MODAL_SLOTS, "footer", classNames)}>{footer}</div>}
      </div>
    </dialog>,
    root
  );
};
