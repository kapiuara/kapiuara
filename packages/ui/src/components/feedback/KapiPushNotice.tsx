import { Bell, BellOff, BellRing } from "lucide-react";
import { useEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf } from "../../hooks/ownerDocument";
import type { KapiCloseReason } from "../closeReason";
import { KapiButton } from "../inputs/KapiButton";
import { present } from "../inputs/inputLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { KapiAlert, type KapiAlertTitleElement, type KapiAlertTone } from "./KapiAlert";
import { PUSH_NOTICE_SLOTS } from "./pushNoticeSlots";
import "./KapiPushNotice.css";

/**
 * Estado de las notificaciones push en este navegador: sin activar, activadas, bloqueadas por el
 * navegador o no compatibles. Lo averigua la app.
 */
export type KapiPushNoticeStatus = "off" | "on" | "blocked" | "unsupported";

/** Textos de `KapiPushNotice` (clave `pushNotice`). */
export type KapiPushNoticeLabels = {
  offTitle: string;
  offDescription: string;
  /** Reemplaza a `offDescription` mientras se activa: el navegador está preguntando. */
  activating: string;
  onTitle: string;
  onDescription: string;
  blockedTitle: string;
  blockedDescription: string;
  /** Cómo desbloquearlo (lo pisa la prop `unblockHelp`). */
  unblockHelp: string;
  unsupportedTitle: string;
  unsupportedDescription: string;
  activate: string;
  deactivate: string;
  /** Botón de `onRecheck`, con el permiso bloqueado. */
  recheck: string;
};

export const DEFAULT_PUSH_NOTICE_LABELS: KapiPushNoticeLabels = {
  offTitle: "Las notificaciones están desactivadas en este navegador",
  offDescription: "Actívalas para recibir avisos aunque no tengas la página abierta.",
  activating: "Si el navegador te pide permiso, elige «Permitir».",
  onTitle: "Las notificaciones están activadas en este navegador",
  onDescription: "Recibirás avisos aunque no tengas la página abierta.",
  blockedTitle: "El navegador bloquea las notificaciones de este sitio",
  blockedDescription: "Sólo tú puedes volver a permitirlas, desde el navegador.",
  unblockHelp:
    "Abre los permisos del sitio, junto a la dirección de la página, permite las notificaciones y vuelve a cargar.",
  unsupportedTitle: "Este navegador no admite notificaciones",
  unsupportedDescription: "Prueba con otro navegador o con otro dispositivo.",
  activate: "Activar",
  deactivate: "Desactivar",
  recheck: "Volver a comprobar"
};

/** Partes de `KapiPushNotice` que acepta `classNames`. */
export type KapiPushNoticeClassNames = KapiClassNames<"pushNotice">;

/** Atributos nativos (`id`, `data-*`, `aria-*`…) van al contenedor. */
export type KapiPushNoticeProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** En qué estado están. El componente no lo consulta: nunca llama a `Notification` ni a un service worker. */
  status: KapiPushNoticeStatus;
  /** Activando (o desactivando): el botón queda ocupado sin perder el foco. */
  loading?: boolean | undefined;
  /** Por qué falló el último intento. Un error que React no pinta (`true`, `""`, `null`) no marca nada. */
  error?: ReactNode | undefined;
  /** «Activar», con `status="off"`: acá la app pide el permiso. Sin esto no hay botón. */
  onActivate?: (() => void) | undefined;
  /** «Desactivar», con `status="on"`. Sin esto no hay botón. */
  onDeactivate?: (() => void) | undefined;
  /** «Volver a comprobar», con `status="blocked"`. Sin esto no hay botón. */
  onRecheck?: (() => void) | undefined;
  /** Hace el aviso descartable, en cualquier estado: dibuja una X. La app lo desmonta y recuerda que se cerró. */
  onClose?: ((reason: KapiCloseReason) => void) | undefined;
  /**
   * Cómo desbloquearlo, con `status="blocked"`: p. ej. los pasos del navegador que detectó la app. Sin
   * la prop, unos pasos que valen para cualquiera (`labels.unblockHelp`); `null` no muestra nada.
   */
  unblockHelp?: ReactNode | undefined;
  /** Nivel de encabezado del título. Sin esto es un `<div>`. */
  titleAs?: KapiAlertTitleElement | undefined;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiPushNoticeLabels> | undefined;
  /** Clases por parte (`root`, `description`, `help`, `error`). Se suman a las propias. */
  classNames?: KapiPushNoticeClassNames | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

const TONES: Record<KapiPushNoticeStatus, KapiAlertTone> = {
  off: "info",
  on: "success",
  blocked: "warning",
  unsupported: "neutral"
};

/** `blocked` lleva el ícono de su tono: el triángulo. */
const ICONS: Partial<Record<KapiPushNoticeStatus, ReactNode>> = {
  off: <Bell size={19} strokeWidth={2} />,
  on: <BellRing size={19} strokeWidth={2} />,
  unsupported: <BellOff size={19} strokeWidth={2} />
};

/**
 * Aviso del estado de las notificaciones push en este navegador, con la acción que corresponde a cada
 * uno. Sólo dibuja y avisa: el permiso y la suscripción son de la app, que le pasa `status`.
 */
export const KapiPushNotice = ({
  status,
  loading = false,
  error,
  onActivate,
  onDeactivate,
  onRecheck,
  onClose,
  unblockHelp,
  titleAs,
  labels,
  className,
  classNames,
  ref,
  ...rest
}: KapiPushNoticeProps) => {
  const tx = useLabels("pushNotice", DEFAULT_PUSH_NOTICE_LABELS, labels);
  const rootRef = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const pressed = useRef(false);

  const failed = present(error);
  const states: Record<KapiPushNoticeStatus, { title: string; description: string }> = {
    off: { title: tx.offTitle, description: loading ? tx.activating : tx.offDescription },
    on: { title: tx.onTitle, description: tx.onDescription },
    blocked: { title: tx.blockedTitle, description: tx.blockedDescription },
    unsupported: { title: tx.unsupportedTitle, description: tx.unsupportedDescription }
  };
  const { title, description } = states[status];
  const actions: Partial<
    Record<KapiPushNoticeStatus, { label: string; run: (() => void) | undefined; main?: boolean }>
  > = {
    off: { label: tx.activate, run: onActivate, main: true },
    on: { label: tx.deactivate, run: onDeactivate },
    blocked: { label: tx.recheck, run: onRecheck }
  };
  const action = actions[status];
  const hasAction = action?.run !== undefined;

  // El botón usado puede desaparecer con el cambio de estado: el foco queda en el aviso y no en `<body>`.
  useEffect(() => {
    const root = rootRef.current;
    const wasPressed = pressed.current;
    // Vale sólo para el cambio que sigue al click: uno posterior no debe mover el foco.
    pressed.current = false;
    if (hasAction || !wasPressed || !root) return;
    const active = activeElementOf(root);
    if (!active || active === root.ownerDocument.body) root.focus();
  }, [status, hasAction]);

  const help = unblockHelp === undefined ? tx.unblockHelp : unblockHelp;
  return (
    <div tabIndex={-1} {...rest} ref={rootRefs} {...slot(PUSH_NOTICE_SLOTS, "root", classNames, className)}>
      <KapiAlert
        tone={failed ? "danger" : TONES[status]}
        icon={failed ? undefined : ICONS[status]}
        title={title}
        titleAs={titleAs}
        onClose={onClose}
        action={
          action?.run && (
            <KapiButton
              size="sm"
              {...(action.main ? { tone: "primary" as const } : { variant: "outline" as const })}
              loading={loading}
              onClick={() => {
                pressed.current = true;
                action.run?.();
              }}
            >
              {action.label}
            </KapiButton>
          )
        }
      >
        <div {...slot(PUSH_NOTICE_SLOTS, "description", classNames)}>{description}</div>
        {status === "blocked" && present(help) && (
          <div {...slot(PUSH_NOTICE_SLOTS, "help", classNames)}>{help}</div>
        )}
        {failed && <div {...slot(PUSH_NOTICE_SLOTS, "error", classNames)}>{error}</div>}
      </KapiAlert>
    </div>
  );
};
