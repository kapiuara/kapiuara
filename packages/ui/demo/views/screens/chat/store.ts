/* Store en memoria del demo de Chat: lo comparten el panel (la lista) y la vista (el hilo), que viven en
   árboles de React distintos. Las reglas son funciones puras sobre el estado; el store sólo las aplica. */
import { useSyncExternalStore } from "react";
import { formatDayLabel, type KapiChatConversation } from "@kapiuara/ui";
import { CHAT_CONTACTS, CHAT_ME, CHAT_NOW, CHAT_SEED, type ChatContact, type ChatMessage } from "./data";

export type ChatState = {
  activeId: string;
  messages: Record<string, ChatMessage[]>;
  /** No leídos por conversación; abrirla lo pone en 0. */
  unread: Record<string, number>;
  /** Mensajes propios enviados: sube con cada uno y es el `followKey` del hilo. */
  sent: number;
};

export const initialChatState = (): ChatState => ({
  activeId: CHAT_CONTACTS[0]?.id ?? "",
  messages: Object.fromEntries(Object.entries(CHAT_SEED).map(([id, list]) => [id, [...list]])),
  unread: Object.fromEntries(CHAT_CONTACTS.map((c) => [c.id, c.unread])),
  sent: 0
});

export const contactOf = (id: string): ChatContact | undefined => CHAT_CONTACTS.find((c) => c.id === id);

/** Abre una conversación y la marca como leída. Un id que no existe no cambia nada. */
export const selectConversation = (state: ChatState, id: string): ChatState =>
  contactOf(id) === undefined ? state : { ...state, activeId: id, unread: { ...state.unread, [id]: 0 } };

/**
 * Agrega un mensaje propio al final de la conversación. La hora es la de `CHAT_NOW` más un minuto por mensaje
 * enviado, así que nunca depende del reloj. Un texto vacío no envía nada.
 */
export const sendMessage = (state: ChatState, id: string, text: string): ChatState => {
  const body = text.trim();
  if (body === "" || contactOf(id) === undefined) return state;
  const sent = state.sent + 1;
  const message: ChatMessage = {
    id: `${id}-out-${sent}`,
    authorId: CHAT_ME,
    name: "Yo",
    at: new Date(CHAT_NOW.getTime() + sent * 60_000),
    status: "sent",
    text: body
  };
  return { ...state, sent, messages: { ...state.messages, [id]: [...(state.messages[id] ?? []), message] } };
};

const pad = (n: number) => String(n).padStart(2, "0");
const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Hora del mensaje (`HH:MM`) si es de hoy; si no, la etiqueta de su día ("ayer", "lunes"…) con la inicial en mayúscula. */
export const listTime = (at: Date, now: Date = CHAT_NOW): string => {
  if (isSameDay(at, now)) return `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  const label = formatDayLabel(at, now);
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Las conversaciones para `KapiChatList`: el preview y la hora salen del último mensaje. */
export const conversationItems = (state: ChatState): KapiChatConversation[] =>
  CHAT_CONTACTS.map((c) => {
    const last = state.messages[c.id]?.at(-1);
    return {
      id: c.id,
      name: c.name,
      preview: last === undefined ? "" : `${last.authorId === CHAT_ME ? "Tú: " : ""}${last.text}`,
      ...(last !== undefined && { time: listTime(last.at) }),
      unread: state.unread[c.id] ?? 0
    };
  });

let state: ChatState = initialChatState();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const apply = (next: ChatState) => {
  if (next === state) return;
  state = next;
  listeners.forEach((fn) => fn());
};

export const useChatStore = (): ChatState =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );

export const openConversation = (id: string) => apply(selectConversation(state, id));
export const send = (id: string, text: string) => apply(sendMessage(state, id, text));
/** Vuelve a la semilla; los tests arrancan siempre de ahí. */
export const resetChatStore = () => apply(initialChatState());
