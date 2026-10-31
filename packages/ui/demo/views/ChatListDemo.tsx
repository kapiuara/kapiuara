import { useState } from "react";
import { KapiChatList, type KapiChatConversation } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const box = {
  maxWidth: 380,
  border: "1px solid var(--kapi-border)",
  borderRadius: 12,
  padding: 8
} as const;

/** Datos fijos: la regresión visual no puede depender de la fecha ni del azar. */
const CONVERSATIONS: KapiChatConversation[] = [
  {
    id: "lucia",
    name: "Lucía Fernández",
    preview: "¿Pudiste revisar el expediente?",
    time: "10:41",
    unread: 3
  },
  {
    id: "evaluación",
    name: "Evaluación de entradas",
    preview: "Ya está el expediente.",
    time: "10:12",
    unread: 128
  },
  { id: "martin", name: "Martín Giménez", preview: "Perfecto, gracias.", time: "Ayer" },
  {
    id: "rrhh",
    name: "Recursos Humanos",
    preview: "Te mandamos el recibo.",
    time: "Lun",
    unread: 1,
    unreadTone: "danger"
  },
  {
    id: "sistemas",
    name: "Sistemas",
    preview: "Fuera de servicio hasta nuevo aviso.",
    time: "12/10",
    disabled: true
  },
  {
    id: "seccion",
    name: "Sección de seguimiento académico de la División de Ciencias Empresariales",
    preview:
      "Quedamos en revisar los criterios de evaluación de las trayectorias parciales durante la próxima reunión plenaria.",
    time: "05/10",
    unread: 2
  }
];

export const ChatListDemo = () => {
  const [activeId, setActiveId] = useState<string | null>("martin");
  return (
    <DemoPage
      title="Lista de conversaciones"
      subtitle="KapiChatList: avatar, nombre y hora arriba; preview de una línea y contador de no leídos abajo. La app es dueña de la conversación activa."
    >
      <DemoCard title="Con una activa, un tope 99+, una deshabilitada y textos largos">
        <div style={box}>
          <KapiChatList items={CONVERSATIONS} activeId={activeId} onSelect={setActiveId} />
        </div>
      </DemoCard>
      <DemoCard title="Vacía">
        <div style={box}>
          <KapiChatList items={[]} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
