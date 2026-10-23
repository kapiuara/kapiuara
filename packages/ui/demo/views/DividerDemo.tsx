import { KapiuaraDivider } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="kapiuara-subtitle">{children}</h2>
);

export const DividerDemo = () => (
  <DemoPage title="Divisor" subtitle="KapiuaraDivider: horizontal, con texto y vertical.">
    <SectionTitle>Horizontal</SectionTitle>
    <div className="kapiuara-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <p>Arriba</p>
      <div style={{ margin: "12px 0" }}>
        <KapiuaraDivider />
      </div>
      <p>Abajo</p>
    </div>

    <SectionTitle>Con texto</SectionTitle>
    <div className="kapiuara-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <KapiuaraDivider label="o continuar con" />
    </div>

    <SectionTitle>Vertical</SectionTitle>
    <div className="kapiuara-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, height: 28 }}>
        <span>Inicio</span>
        <KapiuaraDivider orientation="vertical" />
        <span>Trámites</span>
        <KapiuaraDivider orientation="vertical" />
        <span>Ayuda</span>
      </div>
    </div>
  </DemoPage>
);
