// Lógica pura de la familia de chat (hilo, burbujas, composer): agrupar mensajes y decidir el scroll.

/** Estado de entrega de un mensaje propio. */
export type KapiChatStatus = "sending" | "sent" | "delivered" | "read" | "failed";

/** Mínimo que necesita la lógica de un mensaje; el consumidor lo extiende con su contenido. */
export type KapiChatMessage<Id extends string = string> = {
  /** Identificador estable del mensaje; también es su `key`. */
  id: Id;
  /** Quién lo escribió; se compara con `meId` para saber si es saliente. */
  authorId: string;
  /** Momento en que se envió. */
  at: Date;
  /** Estado de entrega (solo tiene sentido en mensajes salientes). */
  status?: KapiChatStatus | undefined;
};

/** Posición de un mensaje dentro de una corrida del mismo autor. */
export type KapiChatGrouping = "single" | "first" | "middle" | "last";

/** Un renglón del hilo: separador de día, marcador de no leídos o mensaje. */
export type KapiChatEntry<Id extends string = string, M extends KapiChatMessage<Id> = KapiChatMessage<Id>> =
  | { kind: "day"; key: string; at: Date }
  | { kind: "unread"; key: string; count: number }
  | { kind: "message"; key: string; message: M; outgoing: boolean; grouping: KapiChatGrouping };

/** Opciones de `groupChatMessages`. */
export type KapiChatGroupOptions<Id extends string = string> = {
  /** Id del usuario actual: sus mensajes son salientes. */
  meId: string;
  /** Hueco máximo, en milisegundos, para agrupar dos mensajes seguidos del mismo autor. @default 300000 */
  groupGapMs?: number | undefined;
  /**
   * Id del primer mensaje no leído; antes de él se emite el marcador de no leídos. Va en `NoInfer`
   * para que `Id` salga sólo de los mensajes: si participara de la inferencia, pasarle un literal
   * (`"m7"`) lo ancla a ese literal y obliga al consumidor a escribir el argumento de tipo a mano.
   */
  firstUnreadId?: NoInfer<Id> | null | undefined;
};

const DEFAULT_GROUP_GAP_MS = 5 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** `yyyy-mm-dd` del día local de la fecha. */
const localDayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Convierte los mensajes en los renglones del hilo: separadores de día, marcador de no leídos y mensajes
 * con su posición dentro de la corrida del mismo autor. Espera los mensajes en orden cronológico
 * ascendente y NO los ordena.
 *
 * Un mensaje se agrupa con el anterior solo si tiene el mismo autor, no hay entre ellos un separador de
 * día ni el marcador de no leídos, y los separan como mucho `groupGapMs`. El `count` del marcador son los
 * mensajes entrantes desde `firstUnreadId` (inclusive) hasta el final; si ese id no está, no hay marcador.
 */
export const groupChatMessages = <Id extends string, M extends KapiChatMessage<Id>>(
  messages: readonly M[],
  options: KapiChatGroupOptions<Id>
): KapiChatEntry<Id, M>[] => {
  const { meId, groupGapMs = DEFAULT_GROUP_GAP_MS, firstUnreadId = null } = options;
  const entries: KapiChatEntry<Id, M>[] = [];
  const unreadIndex = firstUnreadId === null ? -1 : messages.findIndex((m) => m.id === firstUnreadId);
  const unreadCount =
    unreadIndex < 0 ? 0 : messages.slice(unreadIndex).filter((m) => m.authorId !== meId).length;

  // Posición (en `entries`) de cada mensaje de la corrida abierta, para fijar su `grouping` al cerrarla.
  let run: number[] = [];
  const closeRun = () => {
    run.forEach((entryIndex, i) => {
      const entry = entries[entryIndex];
      if (entry?.kind !== "message") return;
      entry.grouping =
        run.length === 1 ? "single" : i === 0 ? "first" : i === run.length - 1 ? "last" : "middle";
    });
    run = [];
  };

  let prev: M | undefined;
  messages.forEach((message, index) => {
    const newDay = prev === undefined || localDayKey(prev.at) !== localDayKey(message.at);
    const unread = index === unreadIndex;
    if (newDay) entries.push({ kind: "day", key: localDayKey(message.at), at: message.at });
    if (unread) entries.push({ kind: "unread", key: "unread", count: unreadCount });
    const joins =
      prev !== undefined &&
      !newDay &&
      !unread &&
      prev.authorId === message.authorId &&
      message.at.getTime() - prev.at.getTime() <= groupGapMs;
    if (!joins) closeRun();
    run.push(entries.length);
    entries.push({
      kind: "message",
      key: message.id,
      message,
      outgoing: message.authorId === meId,
      grouping: "single"
    });
    prev = message;
  });
  closeRun();
  return entries;
};

/**
 * Si el usuario está al fondo, un mensaje nuevo lo sigue. Si subió a leer algo viejo NO se le mueve el
 * scroll (se le avisa con la píldora); pero un mensaje propio siempre baja, porque lo acaba de enviar.
 * Saber si está al fondo no se calcula acá: sale de `useScrollEdges` (`edges.end === false` es "al fondo").
 */
export const shouldFollowBottom = (state: { atBottom: boolean; outgoing: boolean }): boolean =>
  state.atBottom || state.outgoing;

/** ¿El scroll está al final? `tolerance` absorbe los medios píxeles del zoom. */
export const isAtScrollEnd = (
  m: { scrollTop: number; scrollHeight: number; clientHeight: number },
  tolerance = 2
): boolean => m.scrollHeight - m.clientHeight - m.scrollTop <= tolerance;

/** Textos que necesita `typingText`; estructuralmente son los de `KapiTypingIndicatorLabels`. */
type TypingTextLabels = { one: string; many: string; someone: string };

/**
 * Texto del indicador de escritura, o `null` si no escribe nadie. Una persona con nombre usa `one`
 * (`{name}`); dos o más usan `many` (`{count}` con la cantidad de personas); un nombre vacío o de solo
 * espacios es una persona sin nombre y usa `someone`.
 */
export const typingText = (names: readonly string[] | undefined, labels: TypingTextLabels): string | null => {
  if (names === undefined || names.length === 0) return null;
  if (names.length > 1) return labels.many.replaceAll("{count}", () => String(names.length));
  const name = (names[0] ?? "").trim();
  return name === "" ? labels.someone : labels.one.replaceAll("{name}", () => name);
};
