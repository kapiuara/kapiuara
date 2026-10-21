import {
  CapyAvatar,
  CapyBadge,
  CapyFileViewer,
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

/** PDF mínimo válido (una página con un texto); los offsets del xref se calculan acá. */
const buildDemoPdf = (): Blob => {
  const content = "BT /F1 18 Tf 40 100 Td (Constancia de alumno regular) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
};

const DEMO_PDF = buildDemoPdf();
const DEMO_IMAGE = new Blob(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
      '<rect width="320" height="180" rx="16" fill="#ece8f7"/>' +
      '<circle cx="110" cy="90" r="44" fill="#7c6cf0"/>' +
      '<rect x="170" y="64" width="110" height="14" rx="7" fill="#7c6cf0" opacity=".6"/>' +
      '<rect x="170" y="98" width="80" height="14" rx="7" fill="#7c6cf0" opacity=".35"/></svg>'
  ],
  { type: "image/svg+xml" }
);
const DEMO_CSV = new Blob(["legajo;nombre;nota\n1001;Ana Pérez;9\n1002;Bruno Díaz;7\n"], {
  type: "text/csv"
});

export const DisplayDemo = () => (
  <DemoPage
    title="Display"
    subtitle="Badge, Avatar, Stat (KPI), Timeline y visor de archivos. Badge y Avatar se muestran en «Data · Personas»."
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

    <DemoCard title="CapyFileViewer · PDF desde un Blob">
      <CapyFileViewer src={DEMO_PDF} fileName="constancia.pdf" height="320px" />
    </DemoCard>

    <DemoCard title="CapyFileViewer · imagen y archivo no visualizable">
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
        <CapyFileViewer src={DEMO_IMAGE} fileName="credencial.svg" title="Credencial de ejemplo" />
        <CapyFileViewer src={DEMO_CSV} fileName="notas.csv" />
      </div>
    </DemoCard>
  </DemoPage>
);
