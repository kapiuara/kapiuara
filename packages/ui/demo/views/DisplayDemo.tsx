import {
  CapyAvatar,
  CapyBadge,
  CapyStat,
  CapyTimeline,
  type CapyStatTone,
  type CapyTimelineItem
} from "@capy/ui";
import { Users, GraduationCap, Clock, Bell, TriangleAlert, Wallet } from "lucide-react";
import { CapyIconTile } from "../../src/components/display/CapyIconTile";
import { CapyAvatarGroup } from "../../src/components/display/CapyAvatarGroup";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const TONES: CapyStatTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

const TILE_ICONS = {
  neutral: Bell,
  primary: Users,
  success: GraduationCap,
  info: Wallet,
  warning: Clock,
  danger: TriangleAlert
} as const;

const PEOPLE = [
  { name: "Ana Pérez" },
  { name: "Bruno Díaz" },
  { name: "Carla Gómez" },
  { name: "Diego Silva" },
  { name: "Eva Rojas" },
  { name: "Fede Núñez" },
  { name: "Gala Ruiz" }
];

const HISTORIAL: CapyTimelineItem[] = [
  { text: "Inscripción a Cálculo II", date: "12 mar 2026", tone: "primary" },
  { text: "Aprobó Álgebra (9)", date: "02 mar 2026", tone: "success" },
  { text: "Cambio de plan de estudio", date: "15 feb 2026", tone: "info" },
  { text: "Arancel pendiente", date: "01 feb 2026", tone: "warning" },
  { text: "Baja de materia", date: "20 dic 2025", tone: "danger" },
  { text: "Ingreso a la carrera", date: "01 mar 2025", tone: "muted" }
];

export const DisplayDemo = () => (
  <DemoPage
    title="Display"
    subtitle="Badge, Avatar, Stat (KPI) y Timeline. Badge y Avatar se muestran en «Data · Personas»."
  >
    <DemoCard title="CapyStat">
      <div className="capy-statgrid">
        <CapyStat label="Matriculados" value="1.248" note="+4% vs. 2025" tone="success" />
        <CapyStat label="Pendientes" value="37" note="Requieren revisión" tone="warning" />
        <CapyStat label="Bajas" value="12" note="Último mes" tone="danger" />
        <CapyStat label="Sin nota" value="—" />
      </div>
    </DemoCard>

    <DemoCard title="CapyStat · tonos">
      <div className="capy-statgrid">
        {TONES.map((t) => (
          <CapyStat key={t} label={t} value="128" note="Nota secundaria" tone={t} />
        ))}
      </div>
    </DemoCard>

    <DemoCard title="CapyIconTile · sólido y suave">
      <div style={{ display: "grid", gap: 16 }}>
        {[false, true].map((soft) => (
          <div
            key={String(soft)}
            style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center" }}
          >
            {TONES.map((t) => {
              const Icon = TILE_ICONS[t];
              return <CapyIconTile key={t} tone={t} soft={soft} icon={<Icon />} />;
            })}
          </div>
        ))}
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <CapyIconTile size="sm" icon={<Users />} />
          <CapyIconTile size="md" icon={<Users />} />
          <CapyIconTile size="lg" icon={<Users />} />
          <CapyIconTile size={72} tone="success" icon={<GraduationCap />} />
        </div>
      </div>
    </DemoCard>

    <DemoCard title="CapyAvatarGroup">
      <div style={{ display: "grid", gap: 16 }}>
        <CapyAvatarGroup items={PEOPLE.slice(0, 3)} size="sm" />
        <CapyAvatarGroup items={PEOPLE} />
        <CapyAvatarGroup items={PEOPLE} max={3} size="lg" />
        <CapyAvatarGroup items={PEOPLE} max={2} size={44} />
      </div>
    </DemoCard>

    <DemoCard title="CapyTimeline">
      <div style={{ maxWidth: 480 }}>
        <CapyTimeline items={HISTORIAL} />
      </div>
    </DemoCard>

    <DemoCard title="CapyTimeline · mínimo (sin fecha ni tono) y con nodos">
      <div style={{ maxWidth: 480 }}>
        <CapyTimeline
          items={[
            { text: "Solo texto" },
            {
              text: (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <CapyAvatar name="Ana Pérez" size="sm" /> Ana asignó el trámite{" "}
                  <CapyBadge size="sm">Nuevo</CapyBadge>
                </span>
              ),
              date: "Hoy"
            }
          ]}
        />
      </div>
    </DemoCard>
  </DemoPage>
);
