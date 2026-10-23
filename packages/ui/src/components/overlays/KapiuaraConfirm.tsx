import { useId, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleHelp, Info, Trash2, type LucideProps } from "lucide-react";
import { KapiuaraButton, type KapiuaraButtonVariant } from "../inputs/KapiuaraButton";
import { KapiuaraModal } from "./KapiuaraModal";
import "./KapiuaraConfirm.css";
import type { KapiuaraRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraConfirmVariant = "danger" | "warning" | "success" | "info" | "question";

type VariantSpec = { Icon: ComponentType<LucideProps>; button: KapiuaraButtonVariant };

const VARIANTS: Record<KapiuaraConfirmVariant, VariantSpec> = {
  danger: { Icon: Trash2, button: "danger" },
  warning: { Icon: AlertTriangle, button: "primary" },
  success: { Icon: CheckCircle2, button: "primary" },
  info: { Icon: Info, button: "primary" },
  question: { Icon: CircleHelp, button: "primary" }
};

/**
 * Textos fijos: cancelar, el confirmar por defecto de cada `variant` y el error genérico que
 * muestra `KapiuaraDialogHost` cuando un `onConfirm` asíncrono falla sin mensaje.
 */
export type KapiuaraConfirmLabels = { cancel: string; error: string } & Record<
  KapiuaraConfirmVariant,
  string
>;

export const DEFAULT_CONFIRM_LABELS: KapiuaraConfirmLabels = {
  cancel: "Cancelar",
  danger: "Eliminar",
  warning: "Continuar",
  success: "Aceptar",
  info: "Aceptar",
  question: "Sí",
  error: "No se pudo completar la acción"
};

/** `className`/`style`/`id` van a la tarjeta del modal. */
export type KapiuaraConfirmProps = KapiuaraRootProps & {
  /** Muestra u oculta el diálogo (controlado); al cerrar anima la salida. */
  open: boolean;
  /** danger (default) · warning · success · info · question: define ícono, color y label por defecto. */
  variant?: KapiuaraConfirmVariant | undefined;
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título (qué se va a hacer, consecuencias). */
  message?: ReactNode | undefined;
  /** Default según `variant` (`labels.<variant>`: Eliminar / Continuar / Aceptar / Aceptar / Sí). */
  confirmLabel?: string | undefined;
  /** Gana sobre `labels.cancel` ("Cancelar"). */
  cancelLabel?: string | undefined;
  /** Textos fijos (clave `confirm`). */
  labels?: KapiuaraLabelsOverride<KapiuaraConfirmLabels> | undefined;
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
 * Confirmación Suave (envuelve a KapiuaraModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onClose`. El foco inicial cae en "Cancelar". `loading` y `error`
 * representan una acción asíncrona en curso o fallida (los usa `KapiuaraDialogHost`).
 */
export const KapiuaraConfirm = ({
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
}: KapiuaraConfirmProps) => {
  const titleId = useId();
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS, labels);
  const known = variant in VARIANTS ? variant : "danger";
  const { Icon, button } = VARIANTS[known];
  // Con una acción en curso ningún pedido de cierre llega al padre.
  const requestClose = loading ? () => {} : onClose;

  return (
    <KapiuaraModal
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
          <KapiuaraButton data-autofocus disabled={loading} onClick={onClose}>
            {cancelLabel ?? tx.cancel}
          </KapiuaraButton>
          <KapiuaraButton
            variant={button}
            disabled={loading}
            aria-busy={loading || undefined}
            icon={
              loading ? (
                <span className="kapiuara-spinner kapiuara-confirm__spinner" aria-hidden="true" />
              ) : undefined
            }
            onClick={onConfirm}
          >
            {confirmLabel ?? tx[known]}
          </KapiuaraButton>
        </>
      }
    >
      <div className={`kapiuara-confirm__icon kapiuara-confirm__icon--${known}`}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} className="kapiuara-confirm__title">
        {title}
      </div>
      {message && <div className="kapiuara-confirm__msg">{message}</div>}
      {error !== undefined && error !== null && error !== false && (
        <div className="kapiuara-confirm__error" role="alert">
          {error}
        </div>
      )}
    </KapiuaraModal>
  );
};
