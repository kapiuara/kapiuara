import { useState, type ReactNode } from "react";
import { KapiuaraButton, KapiuaraProgress, type KapiuaraProgressTone } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: KapiuaraProgressTone[] = ["primary", "success", "warning", "danger"];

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
          <KapiuaraProgress value={value} label="Avance de la carrera" showValue />
          <Row>
            <KapiuaraButton size="sm" onClick={() => step(-10)}>
              -10
            </KapiuaraButton>
            <KapiuaraButton size="sm" onClick={() => step(10)}>
              +10
            </KapiuaraButton>
          </Row>
        </div>
      </DemoCard>

      <DemoCard title="Barra · tonos">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          {TONES.map((t, i) => (
            <KapiuaraProgress key={t} tone={t} value={30 + i * 20} label={t} showValue />
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Barra · tamaños">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          <KapiuaraProgress size="sm" value={40} aria-label="Pequeña" />
          <KapiuaraProgress size="md" value={60} aria-label="Mediana" />
          <KapiuaraProgress size="lg" value={80} aria-label="Grande" />
        </div>
      </DemoCard>

      <DemoCard title="Valores fuera de rango (se clampan)">
        <div style={{ display: "grid", gap: 14, maxWidth: 480 }}>
          <KapiuaraProgress value={-20} label="-20" showValue />
          <KapiuaraProgress value={150} label="150" showValue tone="success" />
        </div>
      </DemoCard>

      <DemoCard title="Circular · tonos">
        <Row>
          {TONES.map((t, i) => (
            <KapiuaraProgress key={t} variant="circle" tone={t} value={25 + i * 25} showValue label={t} />
          ))}
        </Row>
      </DemoCard>

      <DemoCard title="Circular · tamaños">
        <Row>
          <KapiuaraProgress variant="circle" size="sm" value={40} showValue aria-label="Pequeño" />
          <KapiuaraProgress variant="circle" size="md" value={65} showValue aria-label="Mediano" />
          <KapiuaraProgress
            variant="circle"
            size="lg"
            value={90}
            showValue
            aria-label="Grande"
            tone="success"
          />
        </Row>
      </DemoCard>
    </DemoPage>
  );
};
