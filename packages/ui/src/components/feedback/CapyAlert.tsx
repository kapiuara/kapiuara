import type { ComponentType, HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";

export type CapyAlertVariant = "info" | "success" | "warning" | "danger";

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor. */
export type CapyAlertProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "role" | "children"> & {
  /** Rol semántico: define color, ícono y si se anuncia como `alert` o `status`. */
  variant?: CapyAlertVariant;
  /** Título en negrita sobre el mensaje. */
  title?: ReactNode;
  /** Mensaje del aviso. */
  children?: ReactNode;
  /** Acción a la derecha (botón, link). */
  action?: ReactNode;
  /**
   * Rol de anuncio. Default: `alert` (asertivo, interrumpe al lector) para `danger`; `status` (cortés)
   * para info/success/warning, porque un aviso inline suele ser contextual y no urgente. Pasar
   * `"alert"` para un warning urgente (p. ej. sesión por vencer) o `"none"` para contenido estático
   * que no debe anunciarse.
   */
  role?: CapyAlertRole;
};

export type CapyAlertRole = "alert" | "status" | "none";

/** Rol ARIA efectivo del alert (`undefined` = sin rol). Pura y exportada para testear. */
export const alertRole = (
  variant: CapyAlertVariant,
  override?: CapyAlertRole
): "alert" | "status" | undefined => {
  const role = override ?? (variant === "danger" ? "alert" : "status");
  return role === "none" ? undefined : role;
};

const ICO: Record<CapyAlertVariant, { Icon: ComponentType<LucideProps>; color: string }> = {
  info: { Icon: Info, color: "var(--capy-info)" },
  success: { Icon: CheckCircle2, color: "var(--capy-success)" },
  warning: { Icon: AlertTriangle, color: "var(--capy-warning)" },
  danger: { Icon: XCircle, color: "var(--capy-danger)" }
};

/**
 * Banner inline (info / success / warning / danger) para formularios, modales y pantallas.
 * `danger` se anuncia como `role="alert"`; el resto como `role="status"` (ver `role`).
 */
export const CapyAlert = ({
  variant = "info",
  title,
  children,
  action,
  className,
  role,
  ...rest
}: CapyAlertProps) => {
  const { Icon, color } = ICO[variant] ?? ICO.info;
  return (
    <div
      {...rest}
      className={`capy-alert capy-alert--${variant}${className ? ` ${className}` : ""}`}
      role={alertRole(variant, role)}
    >
      <Icon className="capy-alert__ico" size={19} strokeWidth={2} color={color} />
      <div className="capy-alert__body">
        {title && <div className="capy-alert__title">{title}</div>}
        {children && <div className="capy-alert__msg">{children}</div>}
      </div>
      {action}
    </div>
  );
};
