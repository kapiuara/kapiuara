import { useId } from "react";
import { createPortal } from "react-dom";
import { usePortalRoot, useNativeDialog } from "./useNativeDialog";
import "./KapiModal.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { LOADING_SLOTS as SLOTS } from "./loadingSlots";
import { useLabels } from "../locale/KapiLocaleProvider";

/** Textos de `KapiLoading`; se pisan con el `KapiLocaleProvider` (la prop `message` les gana). */
export type KapiLoadingLabels = {
  /** Texto bajo el spinner cuando no hay `message`. */
  message: string;
};

/** Partes de `KapiLoading` que acepta `classNames`: `overlay` (el `<dialog>`), `root` (la tarjeta del spinner) y `message`. */
export type KapiLoadingClassNames = KapiClassNames<"loading">;

export const DEFAULT_LOADING_LABELS: KapiLoadingLabels = { message: "Cargando…" };

/** `className`/`style`/`id` van a la tarjeta del spinner (la capa del `<dialog>` cubre la pantalla). */
export type KapiLoadingProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta la capa de carga (controlado). */
  open: boolean;
  /** Texto bajo el spinner; también nombra al diálogo. Sin valor, `labels.message` ("Cargando…"). */
  message?: string | undefined;
  /** Clases por parte: `classNames={{ overlay: "mi-capa" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiLoadingClassNames | undefined;
};

const LoadingDialog = ({
  message,
  root,
  classNames,
  className,
  style,
  id,
  ref: surfaceRef
}: KapiRootProps<HTMLDivElement> & {
  message: string;
  root: HTMLElement;
  classNames?: KapiLoadingClassNames | undefined;
}) => {
  const msgId = useId();
  // Sin onRequestClose = bloqueante: Escape no lo cierra; el fondo queda inert.
  const { ref, dialogProps } = useNativeDialog();
  return createPortal(
    <dialog
      ref={ref}
      {...slot(SLOTS, "overlay", classNames, "kapi-loading-dialog")}
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div ref={surfaceRef} id={id} {...slot(SLOTS, "root", classNames, className)} style={style}>
        <span className="kapi-spinner" aria-hidden="true" />
        <span id={msgId} {...slot(SLOTS, "message", classNames)}>
          {message}
        </span>
      </div>
    </dialog>,
    root
  );
};

/**
 * Overlay bloqueante con spinner + mensaje. Controlado por `open`.
 * Sobre `<dialog>` modal: bloquea clicks, teclado (focus trap) y scroll del body.
 */
export const KapiLoading = ({ open, message, ...surface }: KapiLoadingProps) => {
  const tx = useLabels("loading", DEFAULT_LOADING_LABELS);
  const portalRoot = usePortalRoot();
  const root = open ? portalRoot : null;
  return root ? <LoadingDialog {...surface} message={message ?? tx.message} root={root} /> : null;
};
