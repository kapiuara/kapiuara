import { useId } from "react";
import { createPortal } from "react-dom";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./CapyModal.css";

export type CapyLoadingProps = {
  open: boolean;
  message?: string;
};

const LoadingDialog = ({ message, root }: { message: string; root: HTMLElement }) => {
  const msgId = useId();
  // Sin onRequestClose = bloqueante: Escape no lo cierra; el fondo queda inert.
  const { ref, dialogProps } = useNativeDialog();
  return createPortal(
    <dialog
      ref={ref}
      className="capy-loading-overlay capy-loading-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div className="capy-loading">
        <span className="capy-spinner" aria-hidden="true" />
        <span id={msgId} className="capy-loading__msg">
          {message}
        </span>
      </div>
    </dialog>,
    root
  );
};

/**
 * Overlay bloqueante con spinner Suave + mensaje. Controlado por `open`.
 * Sobre `<dialog>` modal: bloquea clicks, teclado (focus trap) y scroll del body.
 */
export const CapyLoading = ({ open, message = "Cargando…" }: CapyLoadingProps) => {
  const root = open ? getPortalRoot() : null;
  return root ? <LoadingDialog message={message} root={root} /> : null;
};
