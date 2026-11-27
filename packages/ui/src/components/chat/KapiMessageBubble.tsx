import type { HTMLAttributes, ReactNode, Ref } from "react";
import { Check, CheckCheck, Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiChatGrouping, KapiChatStatus } from "./chatLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { MESSAGE_BUBBLE_SLOTS } from "./messageBubbleSlots";
import "./chat.css";

/** Textos del estado de entrega (los lee el lector de pantalla junto al ícono). */
export type KapiMessageBubbleLabels = {
  /** Estado `sending`: el mensaje todavía no salió. */
  sending: string;
  /** Estado `sent`: el servidor lo recibió. */
  sent: string;
  /** Estado `delivered`: llegó al dispositivo del destinatario. */
  delivered: string;
  /** Estado `read`: el destinatario lo leyó. */
  read: string;
  /** Estado `failed`: el envío falló. */
  failed: string;
};

export const DEFAULT_MESSAGE_BUBBLE_LABELS: KapiMessageBubbleLabels = {
  sending: "Enviando",
  sent: "Enviado",
  delivered: "Entregado",
  read: "Leído",
  failed: "No se pudo enviar"
};

/** Partes de `KapiMessageBubble` que acepta `classNames` (`root`, `author`, `reply`, `text`, `media`, `meta`, `time`, `status`). */
export type KapiMessageBubbleClassNames = KapiClassNames<"messageBubble">;

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` de la burbuja. */
export type KapiMessageBubbleProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> & {
  /** Mensaje propio: se alinea a la derecha, teñido, y muestra el estado de entrega. @default false */
  outgoing?: boolean | undefined;
  /** Posición dentro de una corrida del mismo autor; achica los radios del lado del autor. @default "single" */
  grouping?: KapiChatGrouping | undefined;
  /** Nombre del autor; sólo se dibuja en mensajes entrantes (típicamente el primero de la corrida). */
  author?: ReactNode;
  /** Hora ya formateada por el consumidor. */
  time?: ReactNode;
  /** Estado de entrega; sólo se dibuja si la burbuja es saliente. */
  status?: KapiChatStatus | undefined;
  /** Cita del mensaje al que responde, arriba del texto. */
  reply?: ReactNode;
  /** Adjunto o imagen, debajo del texto. */
  media?: ReactNode;
  /** Texto del mensaje (respeta los saltos de línea). */
  children: ReactNode;
  /** Textos del estado de entrega. */
  labels?: KapiLabelsOverride<KapiMessageBubbleLabels> | undefined;
  /** Ref al `<div>` de la burbuja. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `author`, `reply`, `text`, `media`, `meta`, `time`, `status`). Se suman a las propias. */
  classNames?: KapiMessageBubbleClassNames | undefined;
};

const STATUS_ICON: Record<KapiChatStatus, LucideIcon> = {
  sending: Clock,
  sent: Check,
  delivered: CheckCheck,
  read: CheckCheck,
  failed: TriangleAlert
};

const has = (node: ReactNode) => node != null && node !== false;

/** Burbuja de un mensaje de chat: entrante o saliente, agrupable en corridas, con hora, estado, cita y adjunto. */
export const KapiMessageBubble = ({
  outgoing = false,
  grouping = "single",
  author,
  time,
  status,
  reply,
  media,
  children,
  labels,
  ref,
  className,
  classNames,
  ...rest
}: KapiMessageBubbleProps) => {
  const tx = useLabels("messageBubble", DEFAULT_MESSAGE_BUBBLE_LABELS, labels);
  const StatusIcon = outgoing && status !== undefined ? STATUS_ICON[status] : null;
  const showMeta = has(time) || StatusIcon !== null;
  return (
    <div
      {...rest}
      ref={ref}
      {...slot(MESSAGE_BUBBLE_SLOTS, "root", classNames, className)}
      data-direction={outgoing ? "out" : "in"}
      data-grouping={grouping}
    >
      {!outgoing && has(author) && (
        <span {...slot(MESSAGE_BUBBLE_SLOTS, "author", classNames)}>{author}</span>
      )}
      {has(reply) && <div {...slot(MESSAGE_BUBBLE_SLOTS, "reply", classNames)}>{reply}</div>}
      <div {...slot(MESSAGE_BUBBLE_SLOTS, "text", classNames)}>{children}</div>
      {has(media) && <div {...slot(MESSAGE_BUBBLE_SLOTS, "media", classNames)}>{media}</div>}
      {showMeta && (
        <span {...slot(MESSAGE_BUBBLE_SLOTS, "meta", classNames)}>
          {has(time) && (
            // Vestigial y a propósito: ningún CSS estiliza `.kapi-bubble__time`, pero se sigue emitiendo
            // por si una app la apunta. La parte declara `null`, así que escribirla acá no choca con la
            // regla de no escribir a mano la clase de una parte declarada.
            <span {...slot(MESSAGE_BUBBLE_SLOTS, "time", classNames, "kapi-bubble__time")}>{time}</span>
          )}
          {StatusIcon !== null && status !== undefined && (
            <span {...slot(MESSAGE_BUBBLE_SLOTS, "status", classNames)} data-status={status}>
              <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
              <span className="kapi-sr-only">{tx[status]}</span>
            </span>
          )}
        </span>
      )}
    </div>
  );
};
