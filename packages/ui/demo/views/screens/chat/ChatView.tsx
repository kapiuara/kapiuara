import {
  KapiBreadcrumb,
  KapiChatDivider,
  KapiChatThread,
  KapiCluster,
  KapiComposer,
  KapiMessageBubble,
  KapiStack,
  KapiTypingIndicator,
  formatDayLabel,
  groupChatMessages
} from "@kapiuara/ui";
import { CHAT_ME, CHAT_NOW } from "./data";
import { contactOf, send, useChatStore } from "./store";
import "./chat.css";

const pad = (n: number) => String(n).padStart(2, "0");
const timeOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Pantalla de Chat: el hilo de la conversación abierta, quién escribe y el campo de envío. */
export const ChatView = () => {
  const { activeId, messages, sent } = useChatStore();
  const contact = contactOf(activeId);
  const list = messages[activeId] ?? [];
  const entries = groupChatMessages(list, {
    meId: CHAT_ME,
    ...(contact?.firstUnreadId !== undefined && { firstUnreadId: contact.firstUnreadId })
  });

  return (
    <KapiStack gap="var(--kapi-space-7)" fill className="chatscr">
      <KapiCluster justify="between" gap="var(--kapi-space-6)" className="scr__head">
        <div>
          <KapiBreadcrumb items={[{ label: "Chat" }, { label: "Mensajería" }]} />
          <h1 className="kapi-title">{contact?.name}</h1>
          <p className="kapi-muted chatscr__sub">{contact?.subtitle}</p>
        </div>
      </KapiCluster>
      <div className="chatscr__box">
        {/* Un hilo por conversación: al cambiar de chat arranca en el último mensaje. */}
        <KapiChatThread key={activeId} className="chatscr__thread" followKey={sent}>
          {entries.map((entry) => {
            if (entry.kind === "day") {
              return (
                <KapiChatDivider key={`day-${entry.key}`}>
                  {formatDayLabel(entry.at, CHAT_NOW)}
                </KapiChatDivider>
              );
            }
            if (entry.kind === "unread") {
              return (
                <KapiChatDivider key={entry.key} variant="unread">
                  {entry.count === 1 ? "1 mensaje sin leer" : `${entry.count} mensajes sin leer`}
                </KapiChatDivider>
              );
            }
            const { message, outgoing, grouping } = entry;
            return (
              <KapiMessageBubble
                key={entry.key}
                outgoing={outgoing}
                grouping={grouping}
                author={
                  !outgoing && (grouping === "first" || grouping === "single") ? message.name : undefined
                }
                time={timeOf(message.at)}
                status={message.status}
              >
                {message.text}
              </KapiMessageBubble>
            );
          })}
        </KapiChatThread>
        <KapiTypingIndicator names={contact?.typing} />
        <KapiComposer onSubmit={(text) => send(activeId, text)} />
      </div>
    </KapiStack>
  );
};
