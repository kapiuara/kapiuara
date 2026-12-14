import { useState } from "react";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { KapiAvatar } from "../../src/components/display/KapiAvatar";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiPageHeader } from "../../src/components/layout/KapiPageHeader";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";
import { KapiCard } from "../../src/components/layout/KapiCard";
import { KapiText } from "../../src/components/display/KapiText";
import { Copy, Download, GitBranch, Plus } from "lucide-react";

const FILLER = Array.from({ length: 40 }, (_, i) => i + 1);

export function CollapsingHeaderDemo() {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [detail, setDetail] = useState<HTMLDivElement | null>(null);

  return (
    <DemoPage
      title="Header colapsable"
      subtitle="Desplázate dentro del marco: el título grande se reduce a una barra sticky compacta."
    >
      <DemoCard title="KapiPageHeader · muchas acciones en una fila, con ⋯">
        <KapiText muted>
          Las acciones van en una sola fila: las que no entran pasan al menú ⋯ desde el principio, así que la
          principal va al final. En un celular queda sólo la principal y el ⋯; la flecha de volver va siempre
          antes del título, en su renglón.
        </KapiText>
        <KapiCard>
          <KapiPageHeader
            variant="plain"
            title="PreUniversitario · Ciencias Jurídicas"
            back={{ onClick: () => {} }}
            subtitle="Año 2026 · Campus Virtual"
            actions={
              <>
                <KapiButton size="sm" variant="outline" icon={<GitBranch size={15} />}>
                  Cambiar estado del grupo
                </KapiButton>
                <KapiButton size="sm" variant="outline" icon={<Download size={15} />}>
                  Exportar
                </KapiButton>
                <KapiButton size="sm" variant="outline" icon={<Copy size={15} />}>
                  Clonar desde otro grupo
                </KapiButton>
                <KapiButton size="sm" tone="primary" icon={<Plus size={15} />}>
                  Nueva designación
                </KapiButton>
              </>
            }
          />
        </KapiCard>
      </DemoCard>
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
      <DemoCard title="Ficha de detalle · título con volver, fijo al scrollear">
        <KapiText muted>
          La cabecera de un módulo: volver, título y acciones. Al scrollear queda fija arriba como una barra
          compacta con la flecha junto al título; en un celular la acción principal y el ⋯ suben al renglón
          del título.
        </KapiText>
        <div
          ref={setDetail}
          id="demo-detalle-fijo"
          tabIndex={0}
          style={{
            height: 360,
            overflow: "auto",
            border: "1px solid var(--kapi-border)",
            borderRadius: 12,
            background: "var(--kapi-card)"
          }}
        >
          <KapiPageHeader
            title="Acta 7983/2026"
            back={{ onClick: () => {} }}
            chip={<KapiBadge tone="success">Validada</KapiBadge>}
            subtitle="Introducción al Derecho · Mesa de agosto"
            scrollRoot={detail}
            actions={
              <>
                <KapiButton size="sm" variant="outline" icon={<Download size={15} />}>
                  Imprimir
                </KapiButton>
                <KapiButton size="sm" tone="primary" icon={<GitBranch size={15} />}>
                  Rectificar
                </KapiButton>
              </>
            }
          />
          <div style={{ padding: "8px 24px 24px" }}>
            {FILLER.map((n) => (
              <p key={n} style={{ margin: "0 0 12px", color: "var(--kapi-ink-2)" }}>
                Alumno {n}. Nota y condición del acta.
              </p>
            ))}
          </div>
        </div>
      </DemoCard>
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
