import { useId } from "react";
import { createPortal } from "react-dom";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./KapiuaraModal.css";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";

/** `className`/`style`/`id` van a la tarjeta del spinner (la capa del `<dialog>` cubre la pantalla). */
export type KapiuaraLoadingProps = KapiuaraRootProps & {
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
  id
}: KapiuaraRootProps & { message: string; root: HTMLElement }) => {
  const msgId = useId();
  // Sin onRequestClose = bloqueante: Escape no lo cierra; el fondo queda inert.
  const { ref, dialogProps } = useNativeDialog();
  return createPortal(
    <dialog
      ref={ref}
      className="kapiuara-loading-overlay kapiuara-loading-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div id={id} className={joinClasses("kapiuara-loading", className)} style={style}>
        <span className="kapiuara-spinner" aria-hidden="true" />
        <span id={msgId} className="kapiuara-loading__msg">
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
export const KapiuaraLoading = ({ open, message = "Cargando…", ...surface }: KapiuaraLoadingProps) => {
  const root = open ? getPortalRoot() : null;
  return root ? <LoadingDialog {...surface} message={message} root={root} /> : null;
};
