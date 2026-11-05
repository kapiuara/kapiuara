import type { ComponentType, HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";

export type KapiAlertVariant = "info" | "success" | "warning" | "danger";

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor. */
export type KapiAlertProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "role" | "children"> & {
  /** Rol semántico: define color, ícono y si se anuncia como `alert` o `status`. */
  variant?: KapiAlertVariant;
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
  role?: KapiAlertRole;
};

export type KapiAlertRole = "alert" | "status" | "none";

/** Rol ARIA efectivo del alert (`undefined` = sin rol). Pura y exportada para testear. */
export const alertRole = (
  variant: KapiAlertVariant,
  override?: KapiAlertRole
): "alert" | "status" | undefined => {
  const role = override ?? (variant === "danger" ? "alert" : "status");
  return role === "none" ? undefined : role;
};

const ICO: Record<KapiAlertVariant, { Icon: ComponentType<LucideProps>; color: string }> = {
  info: { Icon: Info, color: "var(--kapi-info)" },
  success: { Icon: CheckCircle2, color: "var(--kapi-success)" },
  warning: { Icon: AlertTriangle, color: "var(--kapi-warning)" },
  danger: { Icon: XCircle, color: "var(--kapi-danger)" }
};

/**
 * Banner inline (info / success / warning / danger) para formularios, modales y pantallas.
 * `danger` se anuncia como `role="alert"`; el resto como `role="status"` (ver `role`).
 */
export const KapiAlert = ({
  variant = "info",
  title,
  children,
  action,
  className,
  role,
  ...rest
}: KapiAlertProps) => {
  const { Icon, color } = ICO[variant] ?? ICO.info;
  return (
    <div
      {...rest}
      className={`kapi-alert kapi-alert--${variant}${className ? ` ${className}` : ""}`}
      role={alertRole(variant, role)}
    >
      <Icon className="kapi-alert__ico" size={19} strokeWidth={2} color={color} />
      <div className="kapi-alert__body">
        {title && <div className="kapi-alert__title">{title}</div>}
        {children && <div className="kapi-alert__msg">{children}</div>}
      </div>
      {action}
    </div>
  );
};
