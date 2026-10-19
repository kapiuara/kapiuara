import { useId, type ComponentType, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Trash2, type LucideProps } from "lucide-react";
import { CapyButton, type CapyButtonVariant } from "../inputs/CapyButton";
import { CapyModal } from "./CapyModal";
import "./CapyConfirm.css";
import type { CapyRootProps } from "../rootProps";

export type CapyConfirmVariant = "danger" | "warning" | "success";

type VariantSpec = { Icon: ComponentType<LucideProps>; button: CapyButtonVariant; label: string };

const VARIANTS: Record<CapyConfirmVariant, VariantSpec> = {
  danger: { Icon: Trash2, button: "danger", label: "Eliminar" },
  warning: { Icon: AlertTriangle, button: "primary", label: "Continuar" },
  success: { Icon: CheckCircle2, button: "primary", label: "Aceptar" }
};

/** `className`/`style`/`id` van a la tarjeta del modal. */
export type CapyConfirmProps = CapyRootProps & {
  open: boolean;
  /** danger (default) · warning · success: define ícono, color y label por defecto. */
  variant?: CapyConfirmVariant;
  title: string;
  message?: ReactNode;
  /** Default según `variant`: Eliminar / Continuar / Aceptar. */
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Cancelar, X, Escape o click en el fondo. */
  onCancel: () => void;
};

/**
 * Confirmación Suave (envuelve a CapyModal `sm` sin header). Controlada:
 * `open` + `onConfirm` + `onCancel`. El foco inicial cae en "Cancelar".
 */
export const CapyConfirm = ({
  open,
  variant = "danger",
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  className,
  style,
  id
}: CapyConfirmProps) => {
  const titleId = useId();
  if (!open) return null;
  const { Icon, button, label } = VARIANTS[variant] ?? VARIANTS.danger;

  return (
    <CapyModal
      className={className}
      style={style}
      id={id}
      size="sm"
      hideHeader
      ariaLabelledBy={titleId}
      onClose={onCancel}
      footer={
        <>
          <CapyButton data-autofocus onClick={onCancel}>
            {cancelLabel}
          </CapyButton>
          <CapyButton variant={button} onClick={onConfirm}>
            {confirmLabel ?? label}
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
