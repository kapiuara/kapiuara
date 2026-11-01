import { KapiMessageBubble, type KapiChatStatus } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const STATUSES: KapiChatStatus[] = ["sending", "sent", "delivered", "read", "failed"];

const column = { display: "flex", flexDirection: "column", maxWidth: 460 } as const;

export const ChatBubbleDemo = () => (
  <DemoPage
    title="Burbuja de mensaje"
    subtitle="KapiMessageBubble: entrante o saliente, agrupada en corridas, con hora, estado de entrega, cita y adjunto."
  >
    <DemoCard title="Corrida entrante (first / middle / last)">
      <div style={column}>
        <KapiMessageBubble grouping="first" author="Lucía Fernández" time="10:41">
          Buen día, ¿pudiste revisar el expediente?
        </KapiMessageBubble>
        <KapiMessageBubble grouping="middle" time="10:41">
          Me falta la firma de la secretaría.
        </KapiMessageBubble>
        <KapiMessageBubble grouping="last" time="10:42">
          Avisame cuando lo tengas.
        </KapiMessageBubble>
      </div>
    </DemoCard>
    <DemoCard title="Corrida saliente">
      <div style={column}>
        <KapiMessageBubble outgoing grouping="first" time="10:43" status="read">
          Sí, ya lo revisé.
        </KapiMessageBubble>
        <KapiMessageBubble outgoing grouping="last" time="10:43" status="delivered">
          Te lo paso hoy a la tarde.
        </KapiMessageBubble>
      </div>
    </DemoCard>
    <DemoCard title="Estados de entrega">
      <div style={column}>
        {STATUSES.map((status) => (
          <KapiMessageBubble key={status} outgoing time="10:45" status={status}>
            {`Estado: ${status}`}
          </KapiMessageBubble>
        ))}
      </div>
    </DemoCard>
    <DemoCard title="Con cita de respuesta">
      <div style={column}>
        <KapiMessageBubble
          author="Lucía Fernández"
          time="10:50"
          reply={
            <>
              <strong>Vos</strong>
              <div>Te lo paso hoy a la tarde.</div>
            </>
          }
        >
          Perfecto, gracias.
        </KapiMessageBubble>
      </div>
    </DemoCard>
    <DemoCard title="Con adjunto">
      <div style={column}>
        <KapiMessageBubble
          outgoing
          time="11:02"
          status="sent"
          media={
            <div style={{ padding: 12, border: "1px solid var(--kapi-border)", borderRadius: 8 }}>
              expediente-2026.pdf · 240 KB
            </div>
          }
        >
          Te adjunto el expediente.
        </KapiMessageBubble>
      </div>
    </DemoCard>
    <DemoCard title="Texto largo con saltos de línea">
      <div style={column}>
        <KapiMessageBubble author="Lucía Fernández" time="11:10">
          {
            "Resumen de la reunión:\n- Revisar el expediente\n- Firmar la planilla\n\nEnlace: https://example.com/tramites/expediente/2026/10/planilla-de-reunion-con-un-nombre-extremadamente-largo"
          }
        </KapiMessageBubble>
      </div>
    </DemoCard>
  </DemoPage>
);
