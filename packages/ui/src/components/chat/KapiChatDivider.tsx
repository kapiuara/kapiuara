import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./chat.css";

/** Qué separa un `KapiChatDivider`: un día del hilo o el corte de mensajes no leídos. */
export type KapiChatDividerTone = "day" | "unread";

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` del separador. */
export type KapiChatDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Qué separa: un día del hilo o el corte de mensajes no leídos. @default "day" */
  tone?: KapiChatDividerTone | undefined;
  /** Texto del separador (p. ej. la etiqueta de `formatDayLabel`). */
  children: ReactNode;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Separador de un hilo de chat: una línea con el texto centrado en una cápsula (día o "no leídos"). */
export const KapiChatDivider = ({
  tone = "day",
  children,
  ref,
  className,
  ...rest
}: KapiChatDividerProps) => (
  <div {...rest} ref={ref} className={joinClasses("kapi-chatdiv", className)} data-tone={tone}>
    <span className="kapi-chatdiv__label">{children}</span>
  </div>
);
