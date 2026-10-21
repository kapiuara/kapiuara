import { useId, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Trash2, type LucideProps } from "lucide-react";
import { CapyButton, type CapyButtonVariant } from "../inputs/CapyButton";
import { CapyModal } from "./CapyModal";
import "./CapyConfirm.css";
import type { CapyRootProps } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";

export type CapyConfirmVariant = "danger" | "warning" | "success";

type VariantSpec = { Icon: ComponentType<LucideProps>; button: CapyButtonVariant };

const VARIANTS: Record<CapyConfirmVariant, VariantSpec> = {
  danger: { Icon: Trash2, button: "danger" },
  warning: { Icon: AlertTriangle, button: "primary" },
  success: { Icon: CheckCircle2, button: "primary" }
};

/** Textos fijos: cancelar y el confirmar por defecto de cada `variant`. */
export type CapyConfirmLabels = { cancel: string } & Record<CapyConfirmVariant, string>;

export const DEFAULT_CONFIRM_LABELS: CapyConfirmLabels = {
  cancel: "Cancelar",
  danger: "Eliminar",
  warning: "Continuar",
  success: "Aceptar"
};

/** `className`/`style`/`id` van a la tarjeta del modal. */
export type CapyConfirmProps = CapyRootProps & {
  /** Muestra u oculta el diálogo (controlado). */
  open: boolean;
  /** danger (default) · warning · success: define ícono, color y label por defecto. */
  variant?: CapyConfirmVariant;
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título (qué se va a hacer, consecuencias). */
  message?: ReactNode;
  /** Default según `variant` (`labels.danger`/`warning`/`success`: Eliminar / Continuar / Aceptar). */
  confirmLabel?: string;
  /** Gana sobre `labels.cancel` ("Cancelar"). */
  cancelLabel?: string;
  /** Textos fijos (clave `confirm`). */
  labels?: Partial<CapyConfirmLabels>;
  /** Click en el botón de confirmar. */
  onConfirm: () => void;
  /** Pedido de cierre: Cancelar, X, Escape o click en el fondo. El padre pone `open={false}`. */
  onClose: () => void;
};

/**
 * Confirmación Suave (envuelve a CapyModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onClose`. El foco inicial cae en "Cancelar".
 */
export const CapyConfirm = ({
  open,
  variant = "danger",
  title,
  message,
  confirmLabel,
  cancelLabel,
  labels,
  onConfirm,
  onClose,
  className,
  style,
  id
}: CapyConfirmProps) => {
  const titleId = useId();
  const tx = useLabels("confirm", DEFAULT_CONFIRM_LABELS, labels);
  if (!open) return null;
  const known = variant in VARIANTS ? variant : "danger";
  const { Icon, button } = VARIANTS[known];

  return (
    <CapyModal
      className={className}
      style={style}
      id={id}
      size="sm"
      hideHeader
      ariaLabelledBy={titleId}
      open
      onClose={onClose}
      footer={
        <>
          <CapyButton data-autofocus onClick={onClose}>
            {cancelLabel ?? tx.cancel}
          </CapyButton>
          <CapyButton variant={button} onClick={onConfirm}>
            {confirmLabel ?? tx[known]}
          </CapyButton>
        </>
      }
    >
      <div className={`capy-confirm__icon capy-confirm__icon--${variant}`}>
        <Icon size={28} strokeWidth={2} />
      </div>
      <div id={titleId} className="capy-confirm__title">
        {title}
      </div>
      {message && <div className="capy-confirm__msg">{message}</div>}
    </CapyModal>
  );
};
