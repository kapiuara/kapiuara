import { Fragment, useState } from "react";
import {
  KapiCluster,
  KapiAvatar,
  KapiButton,
  KapiComment,
  KapiCommentComposer,
  KapiFileItem,
  KapiFileList,
  KapiIconButton,
  KapiBadge,
  KapiPerson,
  KapiFileViewer,
  KapiStat,
  KapiTimeline,
  KapiTruncate,
  type KapiStatTone,
  type KapiTimelineItem
} from "@kapiuara/ui";
import {
  Users,
  GraduationCap,
  Clock,
  Bell,
  TriangleAlert,
  Wallet,
  Download,
  ShieldAlert,
  Trash2,
  Check
} from "lucide-react";
import { kapiToast } from "@kapiuara/ui";
import { KapiIconTile } from "../../src/components/display/KapiIconTile";
import { KapiAvatarGroup } from "../../src/components/display/KapiAvatarGroup";
import { DemoCard } from "./DemoCard";
import { KapiImageFrame } from "../../src/components/display/KapiImageFrame";
import { KapiFlowFrame, KapiFlowNode } from "../../src/components/display/KapiFlow";
import { KapiHeadingAnchor } from "../../src/components/display/KapiHeadingAnchor";
import { KapiTitle } from "../../src/components/display/KapiTitle";
import { KapiRoot } from "../../src/components/layout/KapiRoot";
import { KapiPdfPage } from "../../src/components/display/KapiPdfPage";

const LOGO_DEMO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="32"><rect width="32" height="32" rx="6" fill="#6c4fdf"/><text x="40" y="22" font-family="sans-serif" font-size="16" fill="#6c4fdf">Mi app</text></svg>'
  );
import { DemoPage } from "./DemoPage";
import { useHashRoute } from "../useHashRoute";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";

const TONES: KapiStatTone[] = ["neutral", "primary", "success", "info", "warning", "danger"];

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

const HISTORIAL: KapiTimelineItem[] = [
  { text: "Inscripción a Cálculo II", date: "12 mar 2026", tone: "primary" },
  { text: "Aprobó Álgebra (9)", date: "02 mar 2026", tone: "success" },
  { text: "Cambio de plan de estudio", date: "15 feb 2026", tone: "info" },
  { text: "Arancel pendiente", date: "01 feb 2026", tone: "warning" },
  { text: "Baja de materia", date: "20 dic 2025", tone: "danger" },
  { text: "Ingreso a la especialidad", date: "01 mar 2025", tone: "muted" }
];

const EXPEDIENTE: KapiTimelineItem[] = [
  {
    text: "Resolución 412/26",
    date: "12 mar 2026",
    href: "#/contenido/stat-timeline",
    icon: <Check size={13} strokeWidth={3} />,
    tone: "success"
  },
  { text: "A la firma del decano", date: "10 mar 2026", icon: <Clock size={13} strokeWidth={2.4} /> },
  { text: "Hito del circuito", date: "01 mar 2026", marker: <span className="kapi-strong">★</span> },
  { text: "Iniciado", date: "28 feb 2026", tone: "muted" }
];

/** PDF mínimo válido (una página con un texto); los offsets del xref se calculan acá. */
const buildDemoPdf = (): Blob => {
  const content = "BT /F1 18 Tf 40 100 Td (Constancia de participante regular) Tj ET";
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
const DEMO_CSV = new Blob(["expediente;nombre;nota\n1001;Ana Pérez;9\n1002;Bruno Díaz;7\n"], {
  type: "text/csv"
});

const ASUNTO = "Constancia de participante regular con detalle de materias aprobadas y promedio histórico";

const EXPEDIENTES = [
  { id: "EXP-4760", asunto: ASUNTO, estado: "En curso" },
  { id: "EXP-4761", asunto: "Cambio de especialidad", estado: "Nuevo" },
  {
    id: "EXP-4762",
    asunto: "Solicitud de prórroga para la entrega del trabajo final de grado, con aval del tutor",
    estado: "Pendiente"
  }
];

type DisplayTab = "stat" | "timeline" | "texto" | "archivos";

const isDisplayTab = (value: string): value is DisplayTab =>
  value === "stat" || value === "timeline" || value === "texto" || value === "archivos";

const DISPLAY_TABS: KapiTabItem<DisplayTab>[] = [
  { id: "stat", label: "Stat e íconos" },
  { id: "timeline", label: "Timeline" },
  { id: "texto", label: "Texto cortado" },
  { id: "archivos", label: "Visor de archivos" }
];

export const DisplayDemo = () => {
  // Ocho cards de tres familias distintas: sin pestañas eran 2,6 pantallas de scroll.
  // La pestaña es el último nivel de la ruta (`#/display/stat-timeline/timeline`): un deep link o un
  // refresco caen en ella, no en la primera. Sin estado propio: la URL es la fuente.
  const route = useHashRoute();
  const tab: DisplayTab = isDisplayTab(route.param) ? route.param : "stat";
  const setTab = (next: DisplayTab) =>
    route.go(route.group, route.section, next === "stat" ? undefined : next);

  return (
    <DemoPage
      title="Display"
      subtitle="Badge, Avatar, Stat (KPI), Timeline y visor de archivos. Badge y Avatar se muestran en «Data · Personas»."
    >
      <DemoCard title="KapiPerson initials · iniciales propias">
        <div className="kapi-stack">
          <KapiPerson name="María José de la Torre" initials="MT" detail="Iniciales elegidas: MT" />
          <KapiPerson name="María José de la Torre" detail="Iniciales del nombre" />
        </div>
      </DemoCard>
      <DemoCard title="KapiPdfPage · la hoja donde pdf.js dibuja (acá, vacía)">
        <KapiPdfPage canvasLabel="Página de ejemplo" />
      </DemoCard>
      <DemoCard title="<mark> suelto · una coincidencia que la app marca a mano">
        <p>
          Ley de <mark>protección</mark> de datos personales.
        </p>
      </DemoCard>
      <DemoCard title="brandTheme textSize · tamaño de texto base de una raíz">
        <KapiRoot brandTheme={{ textSize: "1.125rem", lineHeight: "1.8" }}>
          <p>
            Este párrafo hereda 18px con interlineado 1.8 de su raíz; los componentes conservan su escala.
          </p>
        </KapiRoot>
      </DemoCard>
      <DemoCard title="KapiHeadingAnchor · el # de un título (pasa el mouse)">
        <KapiTitle level={3} id="demo-ancla-alta">
          Alta de usuarios <KapiHeadingAnchor target="demo-ancla-alta" />
        </KapiTitle>
      </DemoCard>
      <DemoCard title="KapiFlowNode y KapiFlowEdgeLabel · piezas de un diagrama">
        <KapiFlowFrame height={140} surface="surface">
          <div className="kapi-row">
            <KapiFlowNode title="Borrador" subtitle="Ana Pérez" tone="success" size="md" />
            <KapiFlowNode title="En firma" subtitle="actual" tone="primary" selected size="md" />
            <KapiFlowNode title="Publicada" subtitle="pendiente" dim="soft" size="md" />
            <KapiFlowNode
              title="Física II"
              subtitle="Aprobada"
              tone="success"
              stripe="start"
              outline="warning"
              size="md"
            />
          </div>
        </KapiFlowFrame>
      </DemoCard>
      <DemoCard title="KapiImageFrame · vista previa de un logo">
        <KapiCluster>
          <KapiImageFrame src={LOGO_DEMO} alt="Logo de ejemplo" />
          <KapiImageFrame src={LOGO_DEMO} alt="" width={96} height={96} position="center" />
          <KapiImageFrame alt="" />
        </KapiCluster>
      </DemoCard>
      <DemoCard title="KapiBadge plain · estado en línea">
        <KapiCluster>
          <KapiBadge variant="plain" tone="success" dot>
            Vigente
          </KapiBadge>
          <KapiBadge variant="plain" tone="warning" dot>
            Modificada
          </KapiBadge>
          <KapiBadge variant="plain" tone="danger" dot>
            Derogada
          </KapiBadge>
          <KapiBadge variant="plain" tone="info" icon={<Check />}>
            Firma electrónica
          </KapiBadge>
        </KapiCluster>
      </DemoCard>
      <KapiTabs items={DISPLAY_TABS} value={tab} onChange={setTab} aria-label="Familias de display" />
      {tab === "stat" && (
        <>
          <DemoCard title="KapiStat">
            <div className="kapi-statgrid">
              <KapiStat label="Inscriptos" value="1.248" note="+4% vs. 2025" tone="success" />
              <KapiStat label="Pendientes" value="37" note="Requieren revisión" tone="warning" />
              <KapiStat label="Bajas" value="12" note="Último mes" tone="danger" />
              <KapiStat label="Sin nota" value="—" />
            </div>
          </DemoCard>

          <DemoCard title="KapiStat · tonos">
            <div className="kapi-statgrid">
              {TONES.map((t) => (
                <KapiStat key={t} label={t} value="128" note="Nota secundaria" tone={t} />
              ))}
            </div>
          </DemoCard>

          <DemoCard title="KapiIconTile · sólido y suave">
            <div style={{ display: "grid", gap: 16 }}>
              {[false, true].map((soft) => (
                <div
                  key={String(soft)}
                  style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center" }}
                >
                  {TONES.map((t) => {
                    const Icon = TILE_ICONS[t];
                    return <KapiIconTile key={t} tone={t} soft={soft} icon={<Icon />} />;
                  })}
                </div>
              ))}
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <KapiIconTile size="sm" icon={<Users />} />
                <KapiIconTile size="md" icon={<Users />} />
                <KapiIconTile size="lg" icon={<Users />} />
                <KapiIconTile size={72} tone="success" icon={<GraduationCap />} />
              </div>
            </div>
          </DemoCard>

          <DemoCard title="KapiAvatarGroup">
            <div style={{ display: "grid", gap: 16 }}>
              <KapiAvatarGroup items={PEOPLE.slice(0, 3)} size="sm" />
              <KapiAvatarGroup items={PEOPLE} />
              <KapiAvatarGroup items={PEOPLE} max={3} size="lg" />
              <KapiAvatarGroup items={PEOPLE} max={2} size={44} />
            </div>
            <div className="kapi-gal__sub">
              <code>KapiAvatar icon</code>: lo que no es una persona
            </div>
            <div className="kapi-cluster">
              <KapiAvatar name="Becas" icon={<GraduationCap />} tone="primary" size="xs" />
              <KapiAvatar name="Becas" icon={<GraduationCap />} tone="primary" size="sm" />
              <KapiAvatar name="Becas" icon={<GraduationCap />} tone="primary" />
              <KapiAvatar name="Tesorería" icon={<Wallet />} tone="success" size="lg" />
              <KapiAvatar name="Comisión" icon={<Users />} tone="info" size="xl" />
            </div>
          </DemoCard>
        </>
      )}

      {tab === "timeline" && (
        <>
          <DemoCard title="KapiTimeline">
            <div style={{ maxWidth: 480 }}>
              <KapiTimeline items={HISTORIAL} />
            </div>
          </DemoCard>

          <DemoCard title="KapiTimeline · con link, ícono y marcador propio">
            <div style={{ maxWidth: 480 }}>
              <KapiTimeline items={EXPEDIENTE} />
            </div>
            <p className="kapi-muted">
              <code className="kapi-code">href</code> hace link sólo el texto: la fecha queda afuera porque es
              contexto y no destino. <code className="kapi-code">icon</code> va adentro del punto (decorativo:
              el riel entero es <code className="kapi-code">aria-hidden</code>) y{" "}
              <code className="kapi-code">marker</code> reemplaza el punto entero.
            </p>
          </DemoCard>

          <DemoCard title="KapiTimeline · mínimo (sin fecha ni tono) y con nodos">
            <div style={{ maxWidth: 480 }}>
              <KapiTimeline
                items={[
                  { text: "Solo texto" },
                  {
                    text: (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <KapiAvatar name="Ana Pérez" size="sm" /> Ana asignó el trámite{" "}
                        <KapiBadge size="sm">Nuevo</KapiBadge>
                      </span>
                    ),
                    date: "Hoy"
                  }
                ]}
              />
            </div>
          </DemoCard>
        </>
      )}

      {tab === "texto" && (
        <>
          <DemoCard title="KapiTruncate · el tooltip aparece sólo si el texto no entra">
            <div style={{ display: "grid", gap: 14 }}>
              {[460, 260, 150].map((w) => (
                <div
                  key={w}
                  style={{
                    width: w,
                    maxWidth: "100%",
                    border: "1px solid var(--kapi-border)",
                    borderRadius: "var(--kapi-radius-sm)",
                    padding: "var(--kapi-space-3) var(--kapi-space-4)"
                  }}
                >
                  <KapiTruncate text={ASUNTO} />
                </div>
              ))}
              <p className="kapi-muted">
                El mismo texto en tres anchos: en el primero entra y no hay tooltip, en los otros dos el
                ellipsis corta y el hover (o el foco con <span className="kapi-kbd">Tab</span>, si se pide{" "}
                <span className="kapi-code">focusable</span>) muestra el texto completo.
              </p>
            </div>
          </DemoCard>

          <DemoCard title="KapiTruncate · en una celda angosta, que es para lo que existe">
            <div
              style={{ display: "grid", gridTemplateColumns: "120px 1fr 90px", gap: "var(--kapi-space-3)" }}
            >
              <span className="kapi-strong">Expediente</span>
              <span className="kapi-strong">Asunto</span>
              <span className="kapi-strong">Estado</span>
              {EXPEDIENTES.map((e) => (
                <Fragment key={e.id}>
                  <span className="kapi-code">{e.id}</span>
                  <KapiTruncate text={e.asunto} focusable />
                  <KapiBadge size="sm">{e.estado}</KapiBadge>
                </Fragment>
              ))}
            </div>
          </DemoCard>
        </>
      )}

      {tab === "archivos" && (
        <>
          <DemoCard title="KapiFileViewer · PDF desde un Blob">
            <KapiFileViewer src={DEMO_PDF} fileName="constancia.pdf" height="320px" />
          </DemoCard>

          <DemoCard title="KapiFileViewer · imagen y archivo no visualizable">
            <div
              style={{
                display: "grid",
                gap: 16,
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))"
              }}
            >
              <KapiFileViewer src={DEMO_IMAGE} fileName="credencial.svg" title="Credencial de ejemplo" />
              <KapiFileViewer src={DEMO_CSV} fileName="notas.csv" />
            </div>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};

/** Hora de referencia fija de las fechas relativas: el demo y sus capturas no cambian con el reloj. */
const THREAD_NOW = new Date("2026-10-21T12:00:00Z");
const hoursAgo = (h: number) => new Date(THREAD_NOW.getTime() - h * 3_600_000);

type DemoComment = { id: number; author: string; date: Date; body: string; replies: DemoComment[] };

const INITIAL_THREAD: DemoComment[] = [
  {
    id: 1,
    author: "Ana Pérez",
    date: hoursAgo(26),
    body: "Falta la firma del director en la nota de elevación.",
    replies: [
      { id: 2, author: "Bruno Díaz", date: hoursAgo(3), body: "Ya la pide, la subo hoy.", replies: [] }
    ]
  }
];

/** KapiFileItem/KapiFileList y KapiComment/KapiCommentComposer: adjuntos y un hilo de comentarios. */
export const FilesCommentsDemo = () => {
  const [thread, setThread] = useState(INITIAL_THREAD);
  const [nextId, setNextId] = useState(3);
  const add = (text: string) => {
    setThread((list) => [
      ...list,
      { id: nextId, author: "Nicolás A.", date: THREAD_NOW, body: text, replies: [] }
    ]);
    setNextId((n) => n + 1);
  };

  return (
    <DemoPage
      title="Adjuntos y comentarios"
      subtitle="Filas de archivo y comentarios de un hilo, con contenido por props."
    >
      <DemoCard title="KapiFileList · KapiFileItem">
        <KapiFileList aria-label="Adjuntos del trámite" style={{ maxWidth: 640 }}>
          <KapiFileItem
            name="nota-de-elevacion-firmada-por-el-director.pdf"
            size={248_320}
            date={hoursAgo(26)}
            details={["Nota", "Ana Pérez"]}
            status={
              <KapiBadge tone="success" size="sm">
                Verificado
              </KapiBadge>
            }
            onOpen={() => kapiToast.info("Abrirías la vista previa")}
            actions={
              <KapiIconButton
                aria-label="Descargar nota-de-elevacion-firmada-por-el-director.pdf"
                icon={<Download size={16} />}
              />
            }
          />
          <KapiFileItem
            name="dni-frente.jpg"
            mimeType="image/jpeg"
            size={1.4 * 1024 * 1024}
            date={hoursAgo(3)}
            details={["DNI"]}
            status={
              <KapiBadge tone="warning" size="sm">
                En revisión
              </KapiBadge>
            }
            onOpen={() => kapiToast.info("Abrirías la vista previa")}
            actions={<KapiIconButton aria-label="Quitar dni-frente.jpg" icon={<Trash2 size={16} />} />}
          />
          <KapiFileItem
            name="adjunto.exe"
            size={512}
            details={["Otro"]}
            icon={<ShieldAlert size={18} />}
            status={
              <KapiBadge tone="danger" size="sm">
                Bloqueado
              </KapiBadge>
            }
          />
        </KapiFileList>
      </DemoCard>

      <DemoCard title="KapiComment · KapiCommentComposer">
        <div className="kapi-stack" style={{ maxWidth: 640, gap: 16 }}>
          {thread.map((c) => (
            <KapiComment
              key={c.id}
              author={c.author}
              date={c.date}
              now={THREAD_NOW}
              body={c.body}
              actions={
                <KapiButton
                  size="sm"
                  variant="ghost"
                  onClick={() => kapiToast.info(`Responder a ${c.author}`)}
                >
                  Responder
                </KapiButton>
              }
            >
              {c.replies.length > 0 &&
                c.replies.map((r) => (
                  <KapiComment
                    key={r.id}
                    author={r.author}
                    date={r.date}
                    now={THREAD_NOW}
                    body={r.body}
                    meta="editado"
                  />
                ))}
            </KapiComment>
          ))}
          <KapiCommentComposer onSubmit={add} />
        </div>
      </DemoCard>
    </DemoPage>
  );
};
