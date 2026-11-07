import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./chat.css";

/** Qué separa un `KapiChatDivider`: un día del hilo o el corte de mensajes no leídos. */
export type KapiChatDividerVariant = "day" | "unread";

/** @deprecated Usar `KapiChatDividerVariant`: lo que separa no es un color, y `tone` es el color. */
export type KapiChatDividerTone = KapiChatDividerVariant;

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` del separador. */
export type KapiChatDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Qué separa: un día del hilo o el corte de mensajes no leídos. @default "day" */
  variant?: KapiChatDividerVariant | undefined;
  /** Nombre anterior de `variant`, deprecado. @deprecated Usar `variant` (mismos valores). */
  tone?: KapiChatDividerVariant | undefined;
  /** Texto del separador (p. ej. la etiqueta de `formatDayLabel`). */
  children: ReactNode;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Separador de un hilo de chat: una línea con el texto centrado en una cápsula (día o "no leídos"). */
export const KapiChatDivider = ({
  variant,
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- alias deprecado, se mantiene hasta 1.0
  tone,
  children,
  ref,
  className,
  ...rest
}: KapiChatDividerProps) => (
  <div
    {...rest}
    ref={ref}
    className={joinClasses("kapi-chatdiv", className)}
    data-variant={variant ?? tone ?? "day"}
  >
    <span className="kapi-chatdiv__label">{children}</span>
  </div>
);
