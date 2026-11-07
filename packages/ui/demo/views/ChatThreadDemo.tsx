import { useState } from "react";
import {
  KapiButton,
  KapiChatDivider,
  KapiChatThread,
  KapiMessageBubble,
  formatDayLabel,
  groupChatMessages,
  type KapiChatMessage
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

type DemoMessage = KapiChatMessage & { text: string; name: string };

const ME = "yo";
// Fecha fija: el demo entra en la regresión visual, así que nada depende del reloj.
const NOW = new Date(2026, 9, 21, 12, 0);
const at = (day: number, hour: number, minute: number) => new Date(2026, 9, day, hour, minute);
const pad = (n: number) => String(n).padStart(2, "0");
const timeOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const MESSAGES: DemoMessage[] = [
  {
    id: "m1",
    authorId: "lucia",
    name: "Lucía Fernández",
    at: at(14, 16, 5),
    text: "¿Pudiste revisar el expediente?"
  },
  {
    id: "m2",
    authorId: "lucia",
    name: "Lucía Fernández",
    at: at(14, 16, 6),
    text: "Me falta la firma de la secretaría."
  },
  { id: "m3", authorId: ME, name: "Yo", at: at(14, 16, 20), status: "read", text: "Sí, lo reviso hoy." },
  { id: "m4", authorId: ME, name: "Yo", at: at(19, 9, 12), status: "read", text: "Ya está firmado." },
  { id: "m5", authorId: "lucia", name: "Lucía Fernández", at: at(19, 9, 30), text: "Perfecto, gracias." },
  {
    id: "m6",
    authorId: ME,
    name: "Yo",
    at: at(20, 18, 2),
    status: "delivered",
    text: "Te lo mando mañana temprano."
  },
  {
    id: "m7",
    authorId: "lucia",
    name: "Lucía Fernández",
    at: at(21, 8, 40),
    text: "Buen día, ¿llegó el documento?"
  },
  {
    id: "m8",
    authorId: "lucia",
    name: "Lucía Fernández",
    at: at(21, 8, 41),
    text: "Lo necesito antes del mediodía."
  },
  { id: "m9", authorId: "lucia", name: "Lucía Fernández", at: at(21, 8, 55), text: "¿Seguís ahí?" }
];

const NEW_MESSAGE: DemoMessage = {
  id: "m10",
  authorId: "lucia",
  name: "Lucía Fernández",
  at: at(21, 11, 30),
  text: "Ya lo recibí, gracias."
};

const thread = { height: 420, border: "1px solid var(--kapi-border)", borderRadius: 12 } as const;

export const ChatThreadDemo = () => {
  const [messages, setMessages] = useState<DemoMessage[]>(MESSAGES);
  const [unseen, setUnseen] = useState(0);
  const [followKey, setFollowKey] = useState(0);
  const entries = groupChatMessages(messages, { meId: ME, firstUnreadId: "m7" });

  return (
    <DemoPage
      title="Hilo de mensajes"
      subtitle="KapiChatThread sigue al fondo cuando entra un mensaje, respeta al usuario que subió a leer y avisa con una píldora."
    >
      <DemoCard title="Hilo con separadores de día y de no leídos">
        <KapiChatThread
          style={thread}
          unseen={unseen}
          followKey={followKey}
          onAtBottomChange={(atBottom) => {
            if (atBottom) setUnseen(0);
          }}
        >
          {entries.map((entry) => {
            if (entry.kind === "day") {
              return (
                <KapiChatDivider key={`day-${entry.key}`}>{formatDayLabel(entry.at, NOW)}</KapiChatDivider>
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
                author={grouping === "first" || grouping === "single" ? message.name : undefined}
                time={timeOf(message.at)}
                status={message.status}
              >
                {message.text}
              </KapiMessageBubble>
            );
          })}
        </KapiChatThread>
      </DemoCard>
      <DemoCard title="Probar el seguimiento">
        <p className="kapi-muted">
          Subí en el hilo y simulá un mensaje entrante: el hilo no se mueve y aparece la píldora. Si estás al
          fondo, baja solo. Un mensaje propio baja siempre.
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <KapiButton
            onClick={() => {
              setMessages((list) => [...list, { ...NEW_MESSAGE, id: `m${list.length + 1}` }]);
              setUnseen((n) => n + 1);
            }}
          >
            Simular mensaje entrante
          </KapiButton>
          <KapiButton
            tone="primary"
            onClick={() => {
              setMessages((list) => [
                ...list,
                {
                  id: `m${list.length + 1}`,
                  authorId: ME,
                  name: "Yo",
                  at: NOW,
                  status: "sending",
                  text: "Mensaje propio"
                }
              ]);
              setFollowKey((k) => k + 1);
            }}
          >
            Enviar mensaje propio
          </KapiButton>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
