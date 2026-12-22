import type { ComponentType, HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiCloseReason } from "../closeReason";
import { X, type LucideProps } from "lucide-react";
import { STATUS_TONE_ICONS } from "../toneIcons";
import { useToneLook } from "../../hooks/useToneFamilies";
import type { KapiFamilyTone, KapiTone } from "../tone";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { ALERT_SLOTS } from "./alertSlots";
import "./KapiAlert.css";

/** Partes de `KapiAlert` que acepta `classNames` (`root`, `icon`, `body`, `title`, `message`, `close`). */
export type KapiAlertClassNames = KapiClassNames<"alert">;

export type KapiAlertLabels = {
  /** Nombre accesible del botón de cierre (con `onClose`). */
  close: string;
};

export const DEFAULT_ALERT_LABELS: KapiAlertLabels = { close: "Cerrar aviso" };

/**
 * Tonos de `KapiAlert` (subconjunto de `KapiTone`). `neutral` es una nota que no es una novedad (las
 * reglas de una página, cómo funciona un formulario): sin el azul de `info`, que dice «pasó algo».
 */
export type KapiAlertTone = Extract<KapiTone, "neutral" | "info" | "success" | "warning" | "danger">;

/** Nivel de encabezado del título de un aviso. */
export type KapiAlertTitleElement = "h2" | "h3" | "h4" | "h5" | "h6";

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor. */
export type KapiAlertProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "role" | "children"> & {
  /** Ref al `<div>` raíz del aviso. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `icon`, `body`, `title`, `message`, `close`). Se suman a las propias. */
  classNames?: KapiAlertClassNames | undefined;
  /**
   * Rol semántico: define color, ícono y si se anuncia como `alert` o `status`. Una familia propia
   * de la app (`toneFamilies`) pinta el color y usa el ícono y el anuncio de `info`.
   * @default "info"
   */
  tone?: KapiAlertTone | KapiFamilyTone | undefined;
  /** Título en negrita sobre el mensaje. */
  title?: ReactNode;
  /**
   * Nivel de encabezado del título (`"h2"` … `"h6"`), para que entre en el esquema de la página. Sin
   * esto es un `<div>`: el mismo aspecto, sin nivel. El tamaño no cambia con el nivel.
   */
  titleAs?: KapiAlertTitleElement | undefined;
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
  role?: KapiAlertRole | undefined;
  /**
   * Ícono a la izquierda. Sin la prop, el del tono (info, check, triángulo, cruz); `false` lo oculta
   * y un nodo propio lo reemplaza (decorativo: se marca `aria-hidden`).
   */
  icon?: ReactNode | false | undefined;
  /** Hace el aviso descartable: dibuja una X a la derecha que llama a `onClose`. El padre lo desmonta. */
  onClose?: ((reason: KapiCloseReason) => void) | undefined;
  /** Textos fijos (nombre accesible de la X). */
  labels?: KapiLabelsOverride<KapiAlertLabels> | undefined;
};

export type KapiAlertRole = "alert" | "status" | "none";

/** Rol ARIA efectivo del alert (`undefined` = sin rol). Pura y exportada para testear. */
export const alertRole = (tone: KapiAlertTone, override?: KapiAlertRole): "alert" | "status" | undefined => {
  const role = override ?? (tone === "danger" ? "alert" : "status");
  return role === "none" ? undefined : role;
};

const ICO: Record<KapiAlertTone, { Icon: ComponentType<LucideProps>; color: string }> = {
  neutral: { Icon: STATUS_TONE_ICONS.info, color: "var(--kapi-muted)" },
  info: { Icon: STATUS_TONE_ICONS.info, color: "var(--kapi-info)" },
  success: { Icon: STATUS_TONE_ICONS.success, color: "var(--kapi-success)" },
  warning: { Icon: STATUS_TONE_ICONS.warning, color: "var(--kapi-warning)" },
  danger: { Icon: STATUS_TONE_ICONS.danger, color: "var(--kapi-danger)" }
};

/**
 * Banner inline (neutral / info / success / warning / danger) para formularios, modales y pantallas.
 * `danger` se anuncia como `role="alert"`; el resto como `role="status"` (ver `role`).
 */
export const KapiAlert = ({
  tone: toneProp,
  title,
  titleAs,
  children,
  action,
  icon,
  onClose,
  labels,
  className,
  classNames,
  role,
  style,
  ...rest
}: KapiAlertProps) => {
  const tx = useLabels("alert", DEFAULT_ALERT_LABELS, labels);
  // Una familia sin registrar vuelve como `undefined` (el default `info`) y avisa en desarrollo.
  const family = useToneLook("KapiAlert", toneProp);
  const resolved = family.tone ?? "info";
  const tone: KapiAlertTone = resolved in ICO ? (resolved as KapiAlertTone) : "info";
  const { Icon } = ICO[tone];
  const color = family.style ? "var(--kapi-tone)" : ICO[tone].color;
  const Titulo = titleAs ?? "div";
  return (
    <div
      {...rest}
      style={family.style ? { ...family.style, ...style } : style}
      {...slot(
        ALERT_SLOTS,
        "root",
        classNames,
        family.style ? "kapi-alert--family" : `kapi-alert--${tone}`,
        className
      )}
      role={alertRole(tone, role)}
    >
      {icon === undefined ? (
        <Icon {...slot(ALERT_SLOTS, "icon", classNames)} size={19} strokeWidth={2} color={color} />
      ) : icon === false || icon === null ? null : (
        <span
          {...slot(ALERT_SLOTS, "icon", classNames, "kapi-alert__ico--custom")}
          style={{ color }}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <div {...slot(ALERT_SLOTS, "body", classNames)}>
        {title && <Titulo {...slot(ALERT_SLOTS, "title", classNames)}>{title}</Titulo>}
        {children && <div {...slot(ALERT_SLOTS, "message", classNames)}>{children}</div>}
      </div>
      {action != null && action !== false && <div {...slot(ALERT_SLOTS, "action", classNames)}>{action}</div>}
      {onClose && (
        <KapiButton
          {...slot(ALERT_SLOTS, "close", classNames)}
          variant="ghost"
          size="sm"
          iconOnly
          icon={<X size={16} strokeWidth={2.2} aria-hidden="true" />}
          aria-label={tx.close}
          onClick={() => onClose?.("close-button")}
        />
      )}
    </div>
  );
};
