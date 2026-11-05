import { useId } from "react";
import { createPortal } from "react-dom";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./KapiModal.css";
import { joinClasses, type KapiRootProps } from "../rootProps";

/** `className`/`style`/`id` van a la tarjeta del spinner (la capa del `<dialog>` cubre la pantalla). */
export type KapiLoadingProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta la capa de carga (controlado). */
  open: boolean;
  /** Texto bajo el spinner; también nombra al diálogo. */
  message?: string;
};

const LoadingDialog = ({
  message,
  root,
  className,
  style,
  id,
  ref: surfaceRef
}: KapiRootProps<HTMLDivElement> & { message: string; root: HTMLElement }) => {
  const msgId = useId();
  // Sin onRequestClose = bloqueante: Escape no lo cierra; el fondo queda inert.
  const { ref, dialogProps } = useNativeDialog();
  return createPortal(
    <dialog
      ref={ref}
      className="kapi-loading-overlay kapi-loading-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div ref={surfaceRef} id={id} className={joinClasses("kapi-loading", className)} style={style}>
        <span className="kapi-spinner" aria-hidden="true" />
        <span id={msgId} className="kapi-loading__msg">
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
export const KapiLoading = ({ open, message = "Cargando…", ...surface }: KapiLoadingProps) => {
  const root = open ? getPortalRoot() : null;
  return root ? <LoadingDialog {...surface} message={message} root={root} /> : null;
};
