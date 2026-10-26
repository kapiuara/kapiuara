import { KapiTypingIndicator } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

export const ChatTypingDemo = () => (
  <DemoPage
    title="Está escribiendo"
    subtitle="KapiTypingIndicator avisa quién está escribiendo. Es una región aria-live educada: un lector de pantalla lo anuncia sin mover el foco. Sin nombres no dibuja nada."
  >
    <DemoCard title="Una persona">
      <KapiTypingIndicator names={["Lucía Fernández"]} />
    </DemoCard>
    <DemoCard title="Varias personas">
      <KapiTypingIndicator names={["Lucía Fernández", "Martín Giménez", "Rosa Peralta"]} />
    </DemoCard>
    <DemoCard title="Sin nombre">
      <KapiTypingIndicator names={[""]} />
    </DemoCard>
    <DemoCard title="Con textos propios">
      <KapiTypingIndicator
        names={["Ana"]}
        labels={{ one: "{name} is typing…", many: "{count} people are typing…" }}
      />
    </DemoCard>
  </DemoPage>
);
