import { useId, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import { KapiButton } from "../inputs/KapiButton";
import { KapiConfirm, DEFAULT_CONFIRM_LABELS } from "./KapiConfirm";
import { KapiModal } from "./KapiModal";
import { usePortalRoot, useNativeDialog } from "./useNativeDialog";
import "./KapiConfirm.css";
import "./KapiModal.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import {
  confirmErrorMessage,
  dialogStore,
  type KapiAlertDialogOptions,
  type KapiConfirmOptions,
  type KapiAlertDialogTone,
  type KapiDialogStore
} from "./dialogStore";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { CONFIRM_SLOTS } from "./confirmSlots";
import { LOADING_SLOTS } from "./loadingSlots";

/** Textos fijos del host: botón de los avisos y mensaje de carga por defecto. */
export type KapiDialogLabels = { accept: string; loading: string };

export const DEFAULT_DIALOG_LABELS: KapiDialogLabels = { accept: "Aceptar", loading: "Cargando…" };

const ALERT_ICONS: Record<KapiAlertDialogTone, ComponentType<LucideProps>> = {
  success: CheckCircle2,
  danger: XCircle,
  info: Info,
  warning: AlertTriangle
};

export type KapiDialogHostProps = {
  /** Textos fijos (clave `dialog`). Las confirmaciones usan la clave `confirm`. */
  labels?: KapiLabelsOverride<KapiDialogLabels> | undefined;
  /** Store que atiende (default: el global de `kapiConfirm`/`kapiAlertDialog`/`kapiLoading`). */
  store?: KapiDialogStore | undefined;
};

const AlertDialog = ({
  options,
  acceptLabel,
  onClose
}: {
  options: KapiAlertDialogOptions;
  acceptLabel: string;
  onClose: () => void;
}) => {
  const titleId = useId();
  const picked = options.tone ?? "info";
  const tone: KapiAlertDialogTone = picked in ALERT_ICONS ? (picked as KapiAlertDialogTone) : "info";
  const Icon = ALERT_ICONS[tone];
  return (
    <KapiModal
      size="sm"
      hideHeader
      aria-labelledby={titleId}
      open
      onClose={onClose}
      footer={
        <KapiButton data-autofocus tone="primary" onClick={onClose}>
          {options.acceptLabel ?? acceptLabel}
        </KapiButton>
      }
    >
      <div {...slot(CONFIRM_SLOTS, "icon", undefined, `kapi-confirm__icon--${tone}`)}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} {...slot(CONFIRM_SLOTS, "title")}>
        {options.title}
      </div>
      {options.message && <div {...slot(CONFIRM_SLOTS, "message")}>{options.message}</div>}
    </KapiModal>
  );
};

/** `running`: qué acción corre, para que el spinner salga en su botón. */
type ConfirmState = { running: "main" | "secondary" | null; error: string | null };

/**
 * Confirmación de la cola. Con `onConfirm` corre la acción antes de resolver: spinner y botones
 * deshabilitados mientras tanto; si falla, el error queda adentro y se puede reintentar.
 */
const ConfirmDialog = ({
  options,
  onSettle
}: {
  options: KapiConfirmOptions;
  onSettle: (confirmed: boolean) => void;
}) => {
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS);
  const [state, setState] = useState<ConfirmState>({ running: null, error: null });
  // Guarda sincrónica contra doble click antes de que se pinte el estado ocupado.
  const busyRef = useRef(false);

  // `confirmed` es con qué se resuelve la promesa si la acción sale bien: la secundaria da `false`.
  const run = (action: (() => unknown) | undefined, confirmed: boolean) => {
    if (!action) return onSettle(confirmed);
    if (busyRef.current) return;
    busyRef.current = true;
    setState({ running: confirmed ? "main" : "secondary", error: null });
    // new Promise atrapa también un throw sincrónico de la acción.
    new Promise((resolve) => resolve(action())).then(
      () => {
        busyRef.current = false;
        onSettle(confirmed);
      },
      (error: unknown) => {
        busyRef.current = false;
        setState({ running: null, error: confirmErrorMessage(error) ?? tx.error });
      }
    );
  };

  const { secondaryAction } = options;
  // Sin `input` la acción va sin argumentos: un `""` pisaría el valor por defecto de su parámetro.
  const confirm = (value: string) => {
    if (options.input) return run(() => options.onConfirm(value), true);
    const { onConfirm } = options;
    return run(onConfirm && (() => onConfirm()), true);
  };

  return (
    <KapiConfirm
      open
      title={options.title}
      message={options.message}
      tone={options.tone}
      confirmLabel={options.confirmLabel}
      cancelLabel={options.cancelLabel}
      loading={state.running === "main"}
      error={state.error ?? undefined}
      input={options.input}
      secondaryAction={
        secondaryAction && {
          label: secondaryAction.label,
          loading: state.running === "secondary",
          onClick: (value) => run(() => secondaryAction.onClick(value), false)
        }
      }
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
      {...slot(LOADING_SLOTS, "overlay", undefined, "kapi-loading-dialog")}
      aria-modal="true"
      aria-busy="true"
      aria-labelledby={msgId}
      tabIndex={-1}
      {...dialogProps}
    >
      <div {...slot(LOADING_SLOTS, "root")}>
        <span className="kapi-spinner" aria-hidden="true" />
        <span id={msgId} {...slot(LOADING_SLOTS, "message")} role="status">
          {message}
        </span>
      </div>
    </dialog>,
    root
  );
};

/**
 * Montalo una vez en la app: muestra los diálogos imperativos (`kapiConfirm`, `kapiAlertDialog`) de a
 * uno, en orden de llegada, y la capa de carga de `kapiLoading` mientras quede alguna abierta.
 * Abrir un diálogo cierra las cargas de `kapiLoading()`; las de `kapiLoading.run` se ocultan hasta
 * que se vacía la cola. Los pedidos hechos antes de montarlo esperan en la cola.
 */
export const KapiDialogHost = ({ labels, store = dialogStore }: KapiDialogHostProps) => {
  const tx = useLabels("dialog", DEFAULT_DIALOG_LABELS, labels);
  const { dialog, loading } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const portalRoot = usePortalRoot();
  const root = loading && !dialog ? portalRoot : null;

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
      {/* Abrir un diálogo cierra las cargas de `kapiLoading()` (en el store). Las de `run` y las
          abiertas con el diálogo visible no se dibujan: en la top layer quedarían encima y no se
          podría responder. Aparecen cuando se vacía la cola. */}
      {!dialog && loading && root && <LoadingDialog message={loading.message ?? tx.loading} root={root} />}
    </>
  );
};
