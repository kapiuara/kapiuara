import { useState, type ReactNode } from "react";
import { KapiButton, KapiProgress, type KapiProgressTone } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: KapiProgressTone[] = ["primary", "success", "warning", "danger"];

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20 }}>{children}</div>
);

export const ProgressDemo = () => {
  const [value, setValue] = useState(65);
  const step = (d: number) => setValue((v) => Math.min(100, Math.max(0, v + d)));

  return (
    <DemoPage title="Progress" subtitle="Barra lineal y anillo circular; el valor se clampa a 0–100.">
      <DemoCard title="Interactivo">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          <KapiProgress value={value} label="Avance de la especialidad" showValue />
          <Row>
            <KapiButton size="sm" onClick={() => step(-10)}>
              -10
            </KapiButton>
            <KapiButton size="sm" onClick={() => step(10)}>
              +10
            </KapiButton>
          </Row>
        </div>
      </DemoCard>

      <DemoCard title="Barra · tonos">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          {TONES.map((t, i) => (
            <KapiProgress key={t} tone={t} value={30 + i * 20} label={t} showValue />
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Barra · tamaños">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          <KapiProgress size="sm" value={40} aria-label="Pequeña" />
          <KapiProgress size="md" value={60} aria-label="Mediana" />
          <KapiProgress size="lg" value={80} aria-label="Grande" />
        </div>
      </DemoCard>

      <DemoCard title="Valores fuera de rango (se clampan)">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          <KapiProgress value={-20} label="-20" showValue />
          <KapiProgress value={150} label="150" showValue tone="success" />
        </div>
      </DemoCard>

      <DemoCard title="Circular · tonos">
        <Row>
          {TONES.map((t, i) => (
            <KapiProgress key={t} variant="circle" tone={t} value={25 + i * 25} showValue label={t} />
          ))}
        </Row>
      </DemoCard>

      <DemoCard title="Circular · tamaños">
        <Row>
          <KapiProgress variant="circle" size="sm" value={40} showValue aria-label="Pequeño" />
          <KapiProgress variant="circle" size="md" value={65} showValue aria-label="Mediano" />
          <KapiProgress variant="circle" size="lg" value={90} showValue aria-label="Grande" tone="success" />
        </Row>
      </DemoCard>
    </DemoPage>
  );
};
