import { CapyDivider } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

export const DividerDemo = () => (
  <DemoPage title="Divisor" subtitle="CapyDivider: horizontal, con texto y vertical.">
    <SectionTitle>Horizontal</SectionTitle>
    <div className="capy-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <p>Arriba</p>
      <div style={{ margin: "12px 0" }}>
        <CapyDivider />
      </div>
      <p>Abajo</p>
    </div>

    <SectionTitle>Con texto</SectionTitle>
    <div className="capy-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <CapyDivider label="o continuar con" />
    </div>

    <SectionTitle>Vertical</SectionTitle>
    <div className="capy-card" style={{ padding: "18px 20px", maxWidth: 480 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, height: 28 }}>
        <span>Inicio</span>
        <CapyDivider orientation="vertical" />
        <span>Trámites</span>
        <CapyDivider orientation="vertical" />
        <span>Ayuda</span>
      </div>
    </div>
  </DemoPage>
);
