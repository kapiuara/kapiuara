import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CHAT_DIVIDER_SLOTS } from "./chatDividerSlots";
import "./chat.css";

/** Qué separa un `KapiChatDivider`: un día del hilo o el corte de mensajes no leídos. */
export type KapiChatDividerVariant = "day" | "unread";

/** Partes de `KapiChatDivider` que acepta `classNames` (`root`, `label`). */
export type KapiChatDividerClassNames = KapiClassNames<"chatDivider">;

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` del separador. */
export type KapiChatDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Qué separa: un día del hilo o el corte de mensajes no leídos. @default "day" */
  variant?: KapiChatDividerVariant | undefined;
  /** Texto del separador (p. ej. la etiqueta de `formatDayLabel`). */
  children: ReactNode;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `label`). Se suman a las propias. */
  classNames?: KapiChatDividerClassNames | undefined;
};

/** Separador de un hilo de chat: una línea con el texto centrado en una cápsula (día o "no leídos"). */
export const KapiChatDivider = ({
  variant = "day",
  children,
  ref,
  className,
  classNames,
  ...rest
}: KapiChatDividerProps) => (
  <div
    {...rest}
    ref={ref}
    {...slot(CHAT_DIVIDER_SLOTS, "root", classNames, className)}
    data-variant={variant}
  >
    <span {...slot(CHAT_DIVIDER_SLOTS, "label", classNames)}>{children}</span>
  </div>
);
