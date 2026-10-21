import { useId, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import { CapyButton } from "../inputs/CapyButton";
import { CapyConfirm, DEFAULT_CONFIRM_LABELS } from "./CapyConfirm";
import { CapyModal } from "./CapyModal";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./CapyConfirm.css";
import "./CapyModal.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import {
  confirmErrorMessage,
  dialogStore,
  type CapyAlertOptions,
  type CapyConfirmOptions,
  type CapyAlertDialogVariant,
  type CapyDialogStore
} from "./dialogStore";
import type { CapyLabelsOverride } from "../labelsLogic";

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
  labels?: CapyLabelsOverride<CapyDialogLabels> | undefined;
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
      aria-labelledby={titleId}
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

type ConfirmState = { busy: boolean; error: string | null };

/**
 * Confirmación de la cola. Con `onConfirm` corre la acción antes de resolver: spinner y botones
 * deshabilitados mientras tanto; si falla, el error queda adentro y se puede reintentar.
 */
const ConfirmDialog = ({
  options,
  onSettle
}: {
  options: CapyConfirmOptions;
  onSettle: (confirmed: boolean) => void;
}) => {
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS);
  const [state, setState] = useState<ConfirmState>({ busy: false, error: null });
  // Guarda sincrónica contra doble click antes de que se pinte el estado ocupado.
  const busyRef = useRef(false);

  const confirm = () => {
    const action = options.onConfirm;
    if (!action) return onSettle(true);
    if (busyRef.current) return;
    busyRef.current = true;
    setState({ busy: true, error: null });
    // new Promise atrapa también un throw sincrónico de la acción.
    new Promise((resolve) => resolve(action())).then(
      () => {
        busyRef.current = false;
        onSettle(true);
      },
      (error: unknown) => {
        busyRef.current = false;
        setState({ busy: false, error: confirmErrorMessage(error) ?? tx.error });
      }
    );
  };

  return (
    <CapyConfirm
      open
      title={options.title}
      message={options.message}
      variant={options.variant}
      confirmLabel={options.confirmLabel}
      cancelLabel={options.cancelLabel}
      loading={state.busy}
      error={state.error ?? undefined}
      onConfirm={confirm}
      onClose={() => onSettle(false)}
    />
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
 * Abrir un diálogo cierra las cargas de `capyLoading()`; las de `capyLoading.run` se ocultan hasta
 * que se vacía la cola. Los pedidos hechos antes de montarlo esperan en la cola.
 */
export const CapyDialogHost = ({ labels, store = dialogStore }: CapyDialogHostProps) => {
  const tx = useLabels("dialog", DEFAULT_DIALOG_LABELS, labels);
  const { dialog, loading } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const root = loading && !dialog ? getPortalRoot() : null;

  return (
    <>
      {dialog?.kind === "confirm" && (
        <ConfirmDialog
          key={dialog.id}
          options={dialog.options}
          onSettle={(confirmed) => store.settle(dialog.id, confirmed)}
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
      {/* Abrir un diálogo cierra las cargas de `capyLoading()` (en el store). Las de `run` y las
          abiertas con el diálogo visible no se dibujan: en la top layer quedarían encima y no se
          podría responder. Aparecen cuando se vacía la cola. */}
      {!dialog && loading && root && <LoadingDialog message={loading.message ?? tx.loading} root={root} />}
    </>
  );
};
