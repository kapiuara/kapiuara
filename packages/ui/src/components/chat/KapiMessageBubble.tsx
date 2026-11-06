import type { HTMLAttributes, ReactNode, Ref } from "react";
import { Check, CheckCheck, Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import type { KapiChatGrouping, KapiChatStatus } from "./chatLogic";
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
  ...rest
}: KapiMessageBubbleProps) => {
  const tx = useLabels("messageBubble", DEFAULT_MESSAGE_BUBBLE_LABELS, labels);
  const StatusIcon = outgoing && status !== undefined ? STATUS_ICON[status] : null;
  const showMeta = has(time) || StatusIcon !== null;
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses("kapi-bubble", className)}
      data-direction={outgoing ? "out" : "in"}
      data-grouping={grouping}
    >
      {!outgoing && has(author) && <span className="kapi-bubble__author">{author}</span>}
      {has(reply) && <div className="kapi-bubble__reply">{reply}</div>}
      <div className="kapi-bubble__text">{children}</div>
      {has(media) && <div className="kapi-bubble__media">{media}</div>}
      {showMeta && (
        <span className="kapi-bubble__meta">
          {has(time) && <span className="kapi-bubble__time">{time}</span>}
          {StatusIcon !== null && status !== undefined && (
            <span className="kapi-bubble__status" data-status={status}>
              <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
              <span className="kapi-sr-only">{tx[status]}</span>
            </span>
          )}
        </span>
      )}
    </div>
  );
};
