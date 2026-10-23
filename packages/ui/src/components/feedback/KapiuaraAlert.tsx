import type { ComponentType, HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";

export type KapiuaraAlertVariant = "info" | "success" | "warning" | "danger";

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor. */
export type KapiuaraAlertProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "role" | "children"> & {
  /** Rol semántico: define color, ícono y si se anuncia como `alert` o `status`. */
  variant?: KapiuaraAlertVariant;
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
  role?: KapiuaraAlertRole;
};

export type KapiuaraAlertRole = "alert" | "status" | "none";

/** Rol ARIA efectivo del alert (`undefined` = sin rol). Pura y exportada para testear. */
export const alertRole = (
  variant: KapiuaraAlertVariant,
  override?: KapiuaraAlertRole
): "alert" | "status" | undefined => {
  const role = override ?? (variant === "danger" ? "alert" : "status");
  return role === "none" ? undefined : role;
};

const ICO: Record<KapiuaraAlertVariant, { Icon: ComponentType<LucideProps>; color: string }> = {
  info: { Icon: Info, color: "var(--kapiuara-info)" },
  success: { Icon: CheckCircle2, color: "var(--kapiuara-success)" },
  warning: { Icon: AlertTriangle, color: "var(--kapiuara-warning)" },
  danger: { Icon: XCircle, color: "var(--kapiuara-danger)" }
};

/**
 * Banner inline (info / success / warning / danger) para formularios, modales y pantallas.
 * `danger` se anuncia como `role="alert"`; el resto como `role="status"` (ver `role`).
 */
export const KapiuaraAlert = ({
  variant = "info",
  title,
  children,
  action,
  className,
  role,
  ...rest
}: KapiuaraAlertProps) => {
  const { Icon, color } = ICO[variant] ?? ICO.info;
  return (
    <div
      {...rest}
      className={`kapiuara-alert kapiuara-alert--${variant}${className ? ` ${className}` : ""}`}
      role={alertRole(variant, role)}
    >
      <Icon className="kapiuara-alert__ico" size={19} strokeWidth={2} color={color} />
      <div className="kapiuara-alert__body">
        {title && <div className="kapiuara-alert__title">{title}</div>}
        {children && <div className="kapiuara-alert__msg">{children}</div>}
      </div>
      {action}
    </div>
  );
};
