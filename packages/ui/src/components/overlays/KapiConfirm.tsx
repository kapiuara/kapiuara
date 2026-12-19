import { useId, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode } from "react";
import type { KapiCloseReason } from "../closeReason";
import { AlertTriangle, CheckCircle2, CircleHelp, Info, Trash2, type LucideProps } from "lucide-react";
import { KapiButton, type KapiButtonTone } from "../inputs/KapiButton";
import { KapiInput } from "../inputs/KapiInput";
import { KapiModal } from "./KapiModal";
import {
  confirmInputValue,
  isConfirmInputMissing,
  type KapiConfirmInput,
  type KapiConfirmSecondaryAction
} from "./confirmInputLogic";
import "./KapiConfirm.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { CONFIRM_SLOTS as SLOTS } from "./confirmSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiTone } from "../tone";

/** Partes de `KapiConfirm` que acepta `classNames`: `icon`, `title`, `message`, `input` y `error`. */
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
 * Textos fijos: cancelar, el aviso de campo obligatorio (`input.required`), el confirmar por defecto de cada `tone` y el error genérico que
 * muestra `KapiDialogHost` cuando un `onConfirm` asíncrono falla sin mensaje.
 */
export type KapiConfirmLabels = { cancel: string; error: string; required: string } & Record<
  KapiConfirmTone,
  string
>;

export const DEFAULT_CONFIRM_LABELS: KapiConfirmLabels = {
  cancel: "Cancelar",
  danger: "Eliminar",
  warning: "Continuar",
  success: "Aceptar",
  info: "Aceptar",
  question: "Sí",
  error: "No se pudo completar la acción",
  required: "Completa este campo"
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
   * Acción en curso: spinner en el botón de confirmar, todos los botones deshabilitados y ningún
   * cierre (Escape, fondo, X). Default false.
   */
  loading?: boolean | undefined;
  /** Error a mostrar dentro del diálogo (`role="alert"`), p. ej. el de una acción que falló. */
  error?: ReactNode | undefined;
  /**
   * Campo de texto dentro del diálogo, para pedir un motivo o una aclaración. Toma el foco inicial y
   * arranca vacío cada vez que el diálogo se abre. Para más de un campo va un `KapiModal`.
   */
  input?: KapiConfirmInput | undefined;
  /**
   * Segunda salida, entre Cancelar y Confirmar. Comparte el `input` con la principal (y su
   * `required`). Su `loading` es el de esta acción: el spinner va en este botón y todo lo demás se
   * deshabilita, igual que con el `loading` de la principal.
   */
  secondaryAction?: (KapiConfirmSecondaryAction & { loading?: boolean | undefined }) | undefined;
  /** Click en el botón de confirmar. Recibe el texto de `input`, sin espacios en los extremos (`""` sin campo). */
  onConfirm: (value: string) => void;
  /** Clases por parte: `classNames={{ title: "mi-titulo" }}`. Se suman a las propias. La tarjeta se retoca con `className`. */
  classNames?: KapiConfirmClassNames | undefined;
  /** Pedido de cierre: Cancelar, X, Escape o click en el fondo. El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
};

/**
 * Confirmación (envuelve a KapiModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onClose`. El foco inicial cae en "Cancelar", o en el campo si hay `input`. `loading` y `error`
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
  input,
  secondaryAction,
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
  // Cualquiera de las dos acciones en curso traba el diálogo; el spinner va en el botón de la que corre.
  const busy = loading || secondaryAction?.loading === true;
  // Con una acción en curso ningún pedido de cierre llega al padre.
  const requestClose: (reason: KapiCloseReason) => void = busy ? () => {} : onClose;

  const [text, setText] = useState("");
  const [missing, setMissing] = useState(false);
  // Cada apertura arranca limpia: el motivo del pedido anterior no puede viajar en éste.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setText("");
      setMissing(false);
    }
  }
  const fieldRef = useRef<HTMLDivElement>(null);
  /* El botón no se deshabilita con el campo vacío: un botón apagado no dice qué falta. Al apretarlo se
     marca el campo, con su motivo, y el foco vuelve ahí. */
  const submit = (action: (value: string) => unknown) => {
    if (busy) return;
    if (isConfirmInputMissing(input, text)) {
      setMissing(true);
      fieldRef.current?.querySelector<HTMLElement>("input, textarea")?.focus();
      return;
    }
    action(input ? confirmInputValue(text) : "");
  };
  const changeText = (value: string) => {
    setText(value);
    if (confirmInputValue(value) !== "") setMissing(false);
  };
  const field = input && {
    label: input.label,
    required: input.required,
    maxLength: input.maxLength,
    readOnly: busy,
    error: missing ? tx.required : undefined,
    value: text,
    "data-autofocus": true
  };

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
      closeOnEscape={!busy}
      closeOnBackdrop={!busy}
      footer={
        <>
          <KapiButton
            data-autofocus={input ? undefined : true}
            disabled={busy}
            onClick={() => onClose("cancel")}
          >
            {cancelLabel ?? tx.cancel}
          </KapiButton>
          {secondaryAction && (
            <KapiButton
              disabled={loading}
              loading={secondaryAction.loading}
              onClick={() => submit(secondaryAction.onClick)}
            >
              {secondaryAction.label}
            </KapiButton>
          )}
          <KapiButton
            tone={button}
            disabled={busy && !loading}
            loading={loading}
            onClick={() => submit(onConfirm)}
          >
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
      {input && field && (
        <div ref={fieldRef} {...slot(SLOTS, "input", classNames)}>
          {input.multiline ? (
            <KapiInput multiline rows={3} {...field} onChange={(e) => changeText(e.target.value)} />
          ) : (
            <KapiInput
              {...field}
              onChange={(e) => changeText(e.target.value)}
              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                // Enter a mitad de una composición (IME) confirma el texto, no el diálogo.
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                submit(onConfirm);
              }}
            />
          )}
        </div>
      )}
      {error !== undefined && error !== null && error !== false && (
        <div {...slot(SLOTS, "error", classNames)} role="alert">
          {error}
        </div>
      )}
    </KapiModal>
  );
};
