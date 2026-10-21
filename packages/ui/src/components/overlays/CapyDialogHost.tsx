import { useId, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import { CapyButton } from "../inputs/CapyButton";
import { CapyConfirm } from "./CapyConfirm";
import { CapyModal } from "./CapyModal";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./CapyConfirm.css";
import "./CapyModal.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import {
  dialogStore,
  type CapyAlertOptions,
  type CapyAlertDialogVariant,
  type CapyDialogStore
} from "./dialogStore";

/** Textos fijos del host: botón de los avisos y mensaje de carga por defecto. */
export type CapyDialogLabels = { accept: string; loading: string };

export const DEFAULT_DIALOG_LABELS: CapyDialogLabels = { accept: "Aceptar", loading: "Cargando…" };

const ALERT_ICONS: Record<CapyAlertDialogVariant, ComponentType<LucideProps>> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle
};

export type CapyDialogHostProps = {
  /** Textos fijos (clave `dialog`). Las confirmaciones usan la clave `confirm`. */
  labels?: Partial<CapyDialogLabels>;
  /** Store que atiende (default: el global de `capyConfirm`/`capyAlert`/`capyLoading`). */
  store?: CapyDialogStore;
};

const AlertDialog = ({
  options,
  acceptLabel,
  onClose
}: {
  options: CapyAlertOptions;
  acceptLabel: string;
  onClose: () => void;
}) => {
  const titleId = useId();
  const variant = options.variant && options.variant in ALERT_ICONS ? options.variant : "info";
  const Icon = ALERT_ICONS[variant];
  return (
    <CapyModal
      size="sm"
      hideHeader
      ariaLabelledBy={titleId}
      open
      onClose={onClose}
      footer={
        <CapyButton data-autofocus variant="primary" onClick={onClose}>
          {options.acceptLabel ?? acceptLabel}
        </CapyButton>
      }
    >
      <div className={`capy-confirm__icon capy-confirm__icon--${variant}`}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} className="capy-confirm__title">
        {options.title}
      </div>
      {options.message && <div className="capy-confirm__msg">{options.message}</div>}
    </CapyModal>
  );
};

const LoadingDialog = ({ message, root }: { message: string; root: HTMLElement }) => {
  const msgId = useId();
  // Sin onRequestClose = bloqueante: Escape no lo cierra, no hay X y el fondo queda inert.
  const { ref, dialogProps } = useNativeDialog();
  return createPortal(
    <dialog
      ref={ref}
      className="capy-loading-overlay capy-loading-dialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div className="capy-loading">
        <span className="capy-spinner" aria-hidden="true" />
        <span id={msgId} className="capy-loading__msg" role="status">
          {message}
        </span>
      </div>
    </dialog>,
    root
  );
};

/**
 * Montalo una vez en la app: muestra los diálogos imperativos (`capyConfirm`, `capyAlert`) de a
 * uno, en orden de llegada, y la capa de carga de `capyLoading` mientras quede alguna abierta.
 * Los pedidos hechos antes de montarlo esperan en la cola.
 */
export const CapyDialogHost = ({ labels, store = dialogStore }: CapyDialogHostProps) => {
  const tx = useLabels("dialog", DEFAULT_DIALOG_LABELS, labels);
  const { dialog, loading } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const root = loading && !dialog ? getPortalRoot() : null;

  return (
    <>
      {dialog?.kind === "confirm" && (
        <CapyConfirm
          key={dialog.id}
          open
          title={dialog.options.title}
          message={dialog.options.message}
          variant={dialog.options.variant}
          confirmLabel={dialog.options.confirmLabel}
          cancelLabel={dialog.options.cancelLabel}
          onConfirm={() => store.settle(dialog.id, true)}
          onClose={() => store.settle(dialog.id, false)}
        />
      )}
      {dialog?.kind === "alert" && (
        <AlertDialog
          key={dialog.id}
          options={dialog.options}
          acceptLabel={tx.accept}
          onClose={() => store.settle(dialog.id, false)}
        />
      )}
      {/* Mientras haya un diálogo visible la carga no se dibuja: en la top layer quedaría encima
          y no se podría responder. Vuelve cuando se vacía la cola. */}
      {!dialog && loading && root && <LoadingDialog message={loading.message ?? tx.loading} root={root} />}
    </>
  );
};
