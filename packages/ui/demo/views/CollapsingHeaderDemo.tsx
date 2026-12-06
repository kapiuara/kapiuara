import { useState } from "react";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { KapiAvatar } from "../../src/components/display/KapiAvatar";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiPageHeader } from "../../src/components/layout/KapiPageHeader";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";
import { KapiCard } from "../../src/components/layout/KapiCard";
import { KapiText } from "../../src/components/display/KapiText";

const FILLER = Array.from({ length: 40 }, (_, i) => i + 1);

export function CollapsingHeaderDemo() {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);

  return (
    <DemoPage
      title="Header colapsable"
      subtitle="Desplázate dentro del marco: el título grande se reduce a una barra sticky compacta."
    >
      <DemoCard title='KapiPageHeader variant="plain" · cabecera dentro de una hoja'>
        <KapiCard>
          <KapiPageHeader
            variant="plain"
            title="Usuarios"
            subtitle="Quién puede editar cada espacio"
            actions={<KapiButton size="sm">Agregar</KapiButton>}
          />
          <KapiText muted>El contenido de la hoja sigue acá, sin una banda encima.</KapiText>
        </KapiCard>
      </DemoCard>
      <div
        ref={setFrame}
        tabIndex={0}
        style={{
          height: 460,
          overflow: "auto",
          border: "1px solid var(--kapi-border)",
          borderRadius: 12,
          background: "var(--kapi-card)"
        }}
      >
        <KapiPageHeader
          title="Instalaciones I"
          breadcrumbs={[{ label: "Planillas", onClick: () => {} }, { label: "Instalaciones I" }]}
          chip={<KapiBadge tone="warning">Devuelto para corregir</KapiBadge>}
          subtitle="PLANILLA-2026-000352"
          meta="Última actualización: 15/10/2026 · División de Tecnología"
          scrollRoot={frame}
        />
        <div style={{ padding: "8px 24px 24px" }}>
          {FILLER.map((n) => (
            <p key={n} style={{ margin: "0 0 12px", color: "var(--kapi-ink-2)" }}>
              Fila {n}. Contenido de relleno para poder scrollear y observar cómo la cabecera se compacta y
              queda fija en la parte superior del marco.
            </p>
          ))}
        </div>
      </div>
      <KapiPageHeader
        title="Pérez, Ana"
        back={{ onClick: () => {} }}
        leading={<KapiAvatar name="Ana Pérez" size="xl" />}
        subtitle="CI 4.123.456-7 · ana.perez@ejemplo.edu"
        actions={
          <KapiButton variant="tonal" tone="primary" size="sm">
            Editar datos
          </KapiButton>
        }
        sticky={false}
        collapseOnScroll={false}
      />
    </DemoPage>
  );
}

export default CollapsingHeaderDemo;
