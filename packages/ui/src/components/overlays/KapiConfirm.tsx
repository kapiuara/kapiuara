import { useId, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleHelp, Info, Trash2, type LucideProps } from "lucide-react";
import { KapiButton, type KapiButtonVariant } from "../inputs/KapiButton";
import { KapiModal } from "./KapiModal";
import "./KapiConfirm.css";
import type { KapiRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiConfirmVariant = "danger" | "warning" | "success" | "info" | "question";

type VariantSpec = { Icon: ComponentType<LucideProps>; button: KapiButtonVariant };

const VARIANTS: Record<KapiConfirmVariant, VariantSpec> = {
  danger: { Icon: Trash2, button: "danger" },
  warning: { Icon: AlertTriangle, button: "primary" },
  success: { Icon: CheckCircle2, button: "primary" },
  info: { Icon: Info, button: "primary" },
  question: { Icon: CircleHelp, button: "primary" }
};

/**
 * Textos fijos: cancelar, el confirmar por defecto de cada `variant` y el error genérico que
 * muestra `KapiDialogHost` cuando un `onConfirm` asíncrono falla sin mensaje.
 */
export type KapiConfirmLabels = { cancel: string; error: string } & Record<KapiConfirmVariant, string>;

export const DEFAULT_CONFIRM_LABELS: KapiConfirmLabels = {
  cancel: "Cancelar",
  danger: "Eliminar",
  warning: "Continuar",
  success: "Aceptar",
  info: "Aceptar",
  question: "Sí",
  error: "No se pudo completar la acción"
};

/** `className`/`style`/`id` van a la tarjeta del modal. */
export type KapiConfirmProps = KapiRootProps & {
  /** Muestra u oculta el diálogo (controlado); al cerrar anima la salida. */
  open: boolean;
  /** danger (default) · warning · success · info · question: define ícono, color y label por defecto. */
  variant?: KapiConfirmVariant | undefined;
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título (qué se va a hacer, consecuencias). */
  message?: ReactNode | undefined;
  /** Default según `variant` (`labels.<variant>`: Eliminar / Continuar / Aceptar / Aceptar / Sí). */
  confirmLabel?: string | undefined;
  /** Gana sobre `labels.cancel` ("Cancelar"). */
  cancelLabel?: string | undefined;
  /** Textos fijos (clave `confirm`). */
  labels?: KapiLabelsOverride<KapiConfirmLabels> | undefined;
  /**
   * Acción en curso: spinner en el botón de confirmar, los dos botones deshabilitados y ningún
   * cierre (Escape, fondo, X). Default false.
   */
  loading?: boolean | undefined;
  /** Error a mostrar dentro del diálogo (`role="alert"`), p. ej. el de una acción que falló. */
  error?: ReactNode | undefined;
  /** Click en el botón de confirmar. */
  onConfirm: () => void;
  /** Pedido de cierre: Cancelar, X, Escape o click en el fondo. El padre pone `open={false}`. */
  onClose: () => void;
};

/**
 * Confirmación (envuelve a KapiModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onClose`. El foco inicial cae en "Cancelar". `loading` y `error`
 * representan una acción asíncrona en curso o fallida (los usa `KapiDialogHost`).
 */
export const KapiConfirm = ({
  open,
  variant = "danger",
  title,
  message,
  confirmLabel,
  cancelLabel,
  labels,
  loading = false,
  error,
  onConfirm,
  onClose,
  className,
  style,
  id
}: KapiConfirmProps) => {
  const titleId = useId();
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS, labels);
  const known = variant in VARIANTS ? variant : "danger";
  const { Icon, button } = VARIANTS[known];
  // Con una acción en curso ningún pedido de cierre llega al padre.
  const requestClose = loading ? () => {} : onClose;

  return (
    <KapiModal
      className={className}
      style={style}
      id={id}
      size="sm"
      hideHeader
      aria-labelledby={titleId}
      open={open}
      onClose={requestClose}
      closeOnEscape={!loading}
      closeOnBackdrop={!loading}
      footer={
        <>
          <KapiButton data-autofocus disabled={loading} onClick={onClose}>
            {cancelLabel ?? tx.cancel}
          </KapiButton>
          <KapiButton
            variant={button}
            disabled={loading}
            aria-busy={loading || undefined}
            icon={
              loading ? <span className="kapi-spinner kapi-confirm__spinner" aria-hidden="true" /> : undefined
            }
            onClick={onConfirm}
          >
            {confirmLabel ?? tx[known]}
          </KapiButton>
        </>
      }
    >
      <div className={`kapi-confirm__icon kapi-confirm__icon--${known}`}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} className="kapi-confirm__title">
        {title}
      </div>
      {message && <div className="kapi-confirm__msg">{message}</div>}
      {error !== undefined && error !== null && error !== false && (
        <div className="kapi-confirm__error" role="alert">
          {error}
        </div>
      )}
    </KapiModal>
  );
};
