import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";

export type CapyAlertVariant = "info" | "success" | "warning" | "danger";

export type CapyAlertProps = {
  variant?: CapyAlertVariant;
  title?: ReactNode;
  children?: ReactNode;
  /** Acción a la derecha (botón, link). */
  action?: ReactNode;
  className?: string;
};

const ICO: Record<CapyAlertVariant, { Icon: ComponentType<LucideProps>; color: string }> = {
  info: { Icon: Info, color: "var(--capy-info)" },
  success: { Icon: CheckCircle2, color: "var(--capy-success)" },
  warning: { Icon: AlertTriangle, color: "var(--capy-warning)" },
  danger: { Icon: XCircle, color: "var(--capy-danger)" }
};

/** Banner inline (info / success / warning / danger) para formularios, modales y pantallas. */
export const CapyAlert = ({ variant = "info", title, children, action, className }: CapyAlertProps) => {
  const { Icon, color } = ICO[variant] ?? ICO.info;
  return (
    <div className={`capy-alert capy-alert--${variant}${className ? ` ${className}` : ""}`} role="status">
      <Icon className="capy-alert__ico" size={19} strokeWidth={2} color={color} />
      <div className="capy-alert__body">
        {title && <div className="capy-alert__title">{title}</div>}
        {children && <div className="capy-alert__msg">{children}</div>}
      </div>
      {action}
    </div>
  );
};
