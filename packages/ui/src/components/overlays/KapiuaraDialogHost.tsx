import { useId, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import { KapiuaraButton } from "../inputs/KapiuaraButton";
import { KapiuaraConfirm, DEFAULT_CONFIRM_LABELS } from "./KapiuaraConfirm";
import { KapiuaraModal } from "./KapiuaraModal";
import { getPortalRoot, useNativeDialog } from "./useNativeDialog";
import "./KapiuaraConfirm.css";
import "./KapiuaraModal.css";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import {
  confirmErrorMessage,
  dialogStore,
  type KapiuaraAlertOptions,
  type KapiuaraConfirmOptions,
  type KapiuaraAlertDialogVariant,
  type KapiuaraDialogStore
} from "./dialogStore";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Textos fijos del host: botón de los avisos y mensaje de carga por defecto. */
export type KapiuaraDialogLabels = { accept: string; loading: string };

export const DEFAULT_DIALOG_LABELS: KapiuaraDialogLabels = { accept: "Aceptar", loading: "Cargando…" };

const ALERT_ICONS: Record<KapiuaraAlertDialogVariant, ComponentType<LucideProps>> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle
};

export type KapiuaraDialogHostProps = {
  /** Textos fijos (clave `dialog`). Las confirmaciones usan la clave `confirm`. */
  labels?: KapiuaraLabelsOverride<KapiuaraDialogLabels> | undefined;
  /** Store que atiende (default: el global de `kapiuaraConfirm`/`kapiuaraAlert`/`kapiuaraLoading`). */
  store?: KapiuaraDialogStore;
};

const AlertDialog = ({
  options,
  acceptLabel,
  onClose
}: {
  options: KapiuaraAlertOptions;
  acceptLabel: string;
  onClose: () => void;
}) => {
  const titleId = useId();
  const variant = options.variant && options.variant in ALERT_ICONS ? options.variant : "info";
  const Icon = ALERT_ICONS[variant];
  return (
    <KapiuaraModal
      size="sm"
      hideHeader
      aria-labelledby={titleId}
      open
      onClose={onClose}
      footer={
        <KapiuaraButton data-autofocus variant="primary" onClick={onClose}>
          {options.acceptLabel ?? acceptLabel}
        </KapiuaraButton>
      }
    >
      <div className={`kapiuara-confirm__icon kapiuara-confirm__icon--${variant}`}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} className="kapiuara-confirm__title">
        {options.title}
      </div>
      {options.message && <div className="kapiuara-confirm__msg">{options.message}</div>}
    </KapiuaraModal>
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
  options: KapiuaraConfirmOptions;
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
    <KapiuaraConfirm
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
      className="kapiuara-loading-overlay kapiuara-loading-dialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div className="kapiuara-loading">
        <span className="kapiuara-spinner" aria-hidden="true" />
        <span id={msgId} className="kapiuara-loading__msg" role="status">
          {message}
        </span>
      </div>
    </dialog>,
    root
  );
};

/**
 * Montalo una vez en la app: muestra los diálogos imperativos (`kapiuaraConfirm`, `kapiuaraAlert`) de a
 * uno, en orden de llegada, y la capa de carga de `kapiuaraLoading` mientras quede alguna abierta.
 * Abrir un diálogo cierra las cargas de `kapiuaraLoading()`; las de `kapiuaraLoading.run` se ocultan hasta
 * que se vacía la cola. Los pedidos hechos antes de montarlo esperan en la cola.
 */
export const KapiuaraDialogHost = ({ labels, store = dialogStore }: KapiuaraDialogHostProps) => {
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
      {/* Abrir un diálogo cierra las cargas de `kapiuaraLoading()` (en el store). Las de `run` y las
          abiertas con el diálogo visible no se dibujan: en la top layer quedarían encima y no se
          podría responder. Aparecen cuando se vacía la cola. */}
      {!dialog && loading && root && <LoadingDialog message={loading.message ?? tx.loading} root={root} />}
    </>
  );
};
