import { useId, type ComponentType, type ReactNode } from "react";
import type { KapiCloseReason } from "../closeReason";
import { AlertTriangle, CheckCircle2, CircleHelp, Info, Trash2, type LucideProps } from "lucide-react";
import { KapiButton, type KapiButtonTone } from "../inputs/KapiButton";
import { KapiModal } from "./KapiModal";
import "./KapiConfirm.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { CONFIRM_SLOTS as SLOTS } from "./confirmSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiTone } from "../tone";

/** Partes de `KapiConfirm` que acepta `classNames`: `icon`, `title`, `message` y `error`. */
export type KapiConfirmClassNames = KapiClassNames<"confirm">;

/** Tonos de `KapiConfirm`: un subconjunto de `KapiTone` más `question` (el neutro). */
export type KapiConfirmTone = Extract<KapiTone, "danger" | "warning" | "success" | "info"> | "question";

type ToneSpec = { Icon: ComponentType<LucideProps>; button: KapiButtonTone };

const TONES: Record<KapiConfirmTone, ToneSpec> = {
  danger: { Icon: Trash2, button: "danger" },
  warning: { Icon: AlertTriangle, button: "primary" },
  success: { Icon: CheckCircle2, button: "primary" },
  info: { Icon: Info, button: "primary" },
  question: { Icon: CircleHelp, button: "primary" }
};

/**
 * Textos fijos: cancelar, el confirmar por defecto de cada `tone` y el error genérico que
 * muestra `KapiDialogHost` cuando un `onConfirm` asíncrono falla sin mensaje.
 */
export type KapiConfirmLabels = { cancel: string; error: string } & Record<KapiConfirmTone, string>;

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
export type KapiConfirmProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta el diálogo (controlado); al cerrar anima la salida. */
  open: boolean;
  /**
   * question (default) · danger · warning · success · info: define ícono, color del botón de
   * confirmar y su label por defecto.
   *
   * El default es `question` —un signo de pregunta y "Sí"— porque es el neutro. Era `danger`, que
   * dibuja un tacho de basura y rotula "Eliminar", y eso le mentía a la mayoría de las
   * confirmaciones, porque la mayoría no borra nada: confirmar "Rechazar un expediente" —una acción
   * reversible— mostraba un ícono que dice "esto destruye algo". Los dos defaults no fallan igual:
   * un borrado que se anuncia como pregunta se arregla pasando `danger`, y se nota; una acción
   * inocua disfrazada de destructiva asusta a quien la lee y nadie se entera. Quien de verdad borra,
   * lo pide.
   */
  tone?: KapiConfirmTone | undefined;
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título (qué se va a hacer, consecuencias). */
  message?: ReactNode | undefined;
  /** Default según `tone` (`labels.<tone>`: Sí / Eliminar / Continuar / Aceptar / Aceptar). */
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
  /** Clases por parte: `classNames={{ title: "mi-titulo" }}`. Se suman a las propias. La tarjeta se retoca con `className`. */
  classNames?: KapiConfirmClassNames | undefined;
  /** Pedido de cierre: Cancelar, X, Escape o click en el fondo. El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
};

/**
 * Confirmación (envuelve a KapiModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onClose`. El foco inicial cae en "Cancelar". `loading` y `error`
 * representan una acción asíncrona en curso o fallida (los usa `KapiDialogHost`).
 * Sin `tone` es una pregunta neutra; un borrado pide `tone="danger"` explícito (ver la prop).
 */
export const KapiConfirm = ({
  open,
  tone,
  title,
  message,
  confirmLabel,
  cancelLabel,
  labels,
  loading = false,
  error,
  onConfirm,
  onClose,
  classNames,
  className,
  style,
  id,
  ref
}: KapiConfirmProps) => {
  const titleId = useId();
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS, labels);
  /* Un tono que no existe (llega de JS sin tipos) cae al neutro, igual que la ausencia. */
  const picked = tone ?? "question";
  const known: KapiConfirmTone = picked in TONES ? (picked as KapiConfirmTone) : "question";
  const { Icon, button } = TONES[known];
  // Con una acción en curso ningún pedido de cierre llega al padre.
  const requestClose: (reason: KapiCloseReason) => void = loading ? () => {} : onClose;

  return (
    <KapiModal
      ref={ref}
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
          <KapiButton data-autofocus disabled={loading} onClick={() => onClose("cancel")}>
            {cancelLabel ?? tx.cancel}
          </KapiButton>
          <KapiButton tone={button} loading={loading} onClick={onConfirm}>
            {confirmLabel ?? tx[known]}
          </KapiButton>
        </>
      }
    >
      <div {...slot(SLOTS, "icon", classNames, `kapi-confirm__icon--${known}`)}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} {...slot(SLOTS, "title", classNames)}>
        {title}
      </div>
      {message && <div {...slot(SLOTS, "message", classNames)}>{message}</div>}
      {error !== undefined && error !== null && error !== false && (
        <div {...slot(SLOTS, "error", classNames)} role="alert">
          {error}
        </div>
      )}
    </KapiModal>
  );
};
