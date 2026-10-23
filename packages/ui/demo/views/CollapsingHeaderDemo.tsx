import { useState } from "react";
import { KapiuaraBadge } from "../../src/components/display/KapiuaraBadge";
import { KapiuaraPageHeader } from "../../src/components/layout/KapiuaraPageHeader";
import { DemoPage } from "./DemoPage";

const FILLER = Array.from({ length: 40 }, (_, i) => i + 1);

export function CollapsingHeaderDemo() {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);

  return (
    <DemoPage
      title="Header colapsable"
      subtitle="Scrolleá dentro del marco: el título grande se reduce a una barra sticky compacta."
    >
      <div
        ref={setFrame}
        style={{
          height: 460,
          overflow: "auto",
          border: "1px solid var(--kapiuara-border)",
          borderRadius: 12,
          background: "var(--kapiuara-card)"
        }}
      >
        <KapiuaraPageHeader
          title="Instalaciones I"
          chip={<KapiuaraBadge variant="warning">Devuelto para corregir</KapiuaraBadge>}
          subtitle="ACTA-2026-000352"
          meta="Última actualización: 15/10/2026 · Facultad de Ingeniería"
          scrollRoot={frame}
        />
        <div style={{ padding: "8px 24px 24px" }}>
          {FILLER.map((n) => (
            <p key={n} style={{ margin: "0 0 12px", color: "var(--kapiuara-ink-2)" }}>
              Fila {n}. Contenido de relleno para poder scrollear y observar cómo la cabecera se compacta y
              queda fija en la parte superior del marco.
            </p>
          ))}
        </div>
      </div>
    </DemoPage>
  );
}

export default CollapsingHeaderDemo;
