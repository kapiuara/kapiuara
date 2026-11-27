import type { HTMLAttributes, ReactNode, Ref } from "react";
import { KapiAvatar } from "../display/KapiAvatar";
import type { KapiTone } from "../tone";
import { KapiEmpty } from "../feedback/KapiEmpty";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiNavBadge } from "../navigation/KapiNavBadge";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CHAT_LIST_SLOTS } from "./chatListSlots";
import "./chat.css";

/** Textos de la lista de conversaciones. */
export type KapiChatListLabels = {
  /** Nombre accesible de la lista. */
  list: string;
  /** Título del estado vacío. */
  empty: string;
  /** Texto accesible del contador, detrás del número (p. ej. "3 sin leer"). */
  unread: string;
};

export const DEFAULT_CHAT_LIST_LABELS: KapiChatListLabels = {
  list: "Conversaciones",
  empty: "No hay conversaciones",
  unread: "sin leer"
};

/** Una conversación de la lista. */
export type KapiChatConversation<Id extends string = string> = {
  /** Identificador estable; es lo que recibe `onSelect` y lo que compara `activeId`. */
  id: Id;
  /** Nombre que se muestra y del que salen las iniciales del avatar. */
  name: string;
  /** Último mensaje; se recorta a una línea con puntos suspensivos por CSS. */
  preview?: ReactNode;
  /** Hora (o fecha) ya formateada por el consumidor. */
  time?: ReactNode;
  /** Mensajes sin leer; 0 o ausente no dibuja el contador (tope visual "99+"). */
  unread?: number | undefined;
  /** Color del contador, como `KapiBadge`. @default "primary" */
  unreadTone?: KapiTone | undefined;
  /** URL de la imagen del avatar; sin ella se dibujan las iniciales. */
  avatarSrc?: string | undefined;
  /** Pisa las iniciales calculadas desde `name`. */
  initials?: string | undefined;
  /** Deshabilita el ítem: no se puede elegir y no dispara `onSelect`. */
  disabled?: boolean | undefined;
};

/** Partes de `KapiChatList` que acepta `classNames` (`root`, `item`, `avatar`, `main`, `top`, `name`, `time`, `bottom`, `preview`). */
export type KapiChatListClassNames = KapiClassNames<"chatList">;

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al contenedor de la lista. */
export type KapiChatListProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onSelect"
> & {
  /** Las conversaciones, en el orden en que se dibujan. */
  items: readonly KapiChatConversation<Id>[];
  /** Id de la conversación abierta (resaltada y con `aria-current`); `null` o sin valor no marca ninguna. */
  activeId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id al elegir una conversación; la app es dueña de `activeId`. */
  onSelect?: ((id: Id) => void) | undefined;
  /** Qué mostrar sin conversaciones; sin esto, un `KapiEmpty` con `labels.empty`. */
  emptyMessage?: ReactNode;
  /** Textos de la lista (clave `chatList`). */
  labels?: KapiLabelsOverride<KapiChatListLabels> | undefined;
  /** Ref al contenedor de la lista. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `item`, `avatar`, `main`, `top`, `name`, `time`, `bottom`, `preview`). Se suman a las propias. */
  classNames?: KapiChatListClassNames | undefined;
};

/**
 * Lista de conversaciones de dos líneas (nombre y hora arriba; preview y no leídos abajo) con avatar.
 * Cada ítem es un `<button>` en el orden natural de tabulación, como los de `KapiPanelList`; el contador
 * es `KapiNavBadge` y el avatar `KapiAvatar`. El nombre accesible del ítem sale de su contenido (nombre,
 * hora, preview y "N sin leer"); el avatar va oculto para no repetir el nombre.
 */
export const KapiChatList = <Id extends string = string>({
  items,
  activeId,
  onSelect,
  emptyMessage,
  labels,
  ref,
  className,
  classNames,
  ...rest
}: KapiChatListProps<Id>) => {
  const tx = useLabels("chatList", DEFAULT_CHAT_LIST_LABELS, labels);
  // Sin `emptyMessage`, `KapiEmpty` con el texto del locale (`null` no dibuja nada).
  const empty = emptyMessage;
  if (items.length === 0)
    return (
      <div {...rest} ref={ref} {...slot(CHAT_LIST_SLOTS, "root", classNames, className)}>
        {empty === undefined ? <KapiEmpty title={tx.empty} /> : empty}
      </div>
    );
  return (
    <div
      aria-label={tx.list}
      {...rest}
      ref={ref}
      role="group"
      {...slot(CHAT_LIST_SLOTS, "root", classNames, className)}
    >
      {items.map((item) => {
        const active = activeId != null && activeId === item.id;
        const unread = item.unread ?? 0;
        return (
          <button
            key={item.id}
            type="button"
            {...slot(CHAT_LIST_SLOTS, "item", classNames, active && "kapi-chatlist__item--on")}
            aria-current={active ? "page" : undefined}
            disabled={item.disabled}
            onClick={() => onSelect?.(item.id)}
          >
            <span {...slot(CHAT_LIST_SLOTS, "avatar", classNames)} aria-hidden="true">
              <KapiAvatar
                name={item.name}
                {...(item.initials !== undefined && { initials: item.initials })}
                {...(item.avatarSrc !== undefined && { src: item.avatarSrc })}
              />
            </span>
            <span {...slot(CHAT_LIST_SLOTS, "main", classNames)}>
              <span {...slot(CHAT_LIST_SLOTS, "top", classNames)}>
                <span {...slot(CHAT_LIST_SLOTS, "name", classNames)}>{item.name}</span>
                {item.time != null && <span {...slot(CHAT_LIST_SLOTS, "time", classNames)}>{item.time}</span>}
              </span>
              <span {...slot(CHAT_LIST_SLOTS, "bottom", classNames)}>
                <span {...slot(CHAT_LIST_SLOTS, "preview", classNames)}>{item.preview}</span>
                <KapiNavBadge value={unread} tone={item.unreadTone} label={`${unread} ${tx.unread}`} />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
