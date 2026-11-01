import { useMemo, useState, type ReactNode } from "react";
import {
  KapiAvatar,
  KapiBadge,
  KapiButton,
  KapiTable,
  type KapiTableColumn,
  type KapiAvatarColor,
  type KapiBadgeVariant
} from "@kapiuara/ui";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Estado = "Activo" | "Finalizado" | "Suspendido" | "Baja";

type Persona = {
  id: number;
  nombre: string;
  dni: string;
  perspectivas: string[];
  especialidades: string[];
  sede: string;
  estado: Estado;
};

const ESTADO_VARIANT: Record<Estado, KapiBadgeVariant> = {
  Activo: "success",
  Finalizado: "info",
  Suspendido: "warning",
  Baja: "danger"
};

const NOMBRES = [
  "Ana Pérez",
  "Bruno Díaz",
  "Carla Gómez",
  "Diego Ruiz",
  "Eva Soto",
  "Fede Luna",
  "Gala Vera",
  "Hugo Paz",
  "Inés Roca",
  "Julián Mora",
  "Lucía Ferreira"
];
const ESPECIALIDADES = ["Operaciones", "Arquitectura", "Legales", "Tecnología", "Atención"];
const SEDES = ["Montevideo", "Salto", "Maldonado", "Rivera"];
const ESTADOS: Estado[] = ["Activo", "Activo", "Finalizado", "Suspendido", "Activo", "Baja"];
const PERSPECTIVAS = [
  ["Participante"],
  ["Participante", "Agente"],
  ["Agente"],
  ["Participante", "Agente", "Responsable"]
];

const PERSONAS: Persona[] = Array.from({ length: 22 }, (_, i) => ({
  id: i + 1,
  nombre: `${NOMBRES[i % NOMBRES.length] ?? ""}${i >= NOMBRES.length ? " Jr." : ""}`,
  dni: `${(3_000_000 + i * 187_341).toLocaleString("es-UY").replace(/,/g, ".")}-${i % 10}`,
  perspectivas: PERSPECTIVAS[i % PERSPECTIVAS.length] ?? [],
  especialidades: Array.from(
    { length: 1 + (i % 3 === 0 ? 1 : 0) },
    (_, k) => ESPECIALIDADES[(i + k) % ESPECIALIDADES.length] ?? ""
  ),
  sede: SEDES[i % SEDES.length] ?? "",
  estado: ESTADOS[i % ESTADOS.length] ?? "Activo"
}));

const VARIANTS: KapiBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];
const COLORS: KapiAvatarColor[] = ["auto", ...VARIANTS];

/** Primera perspectiva con su variante; el resto se resume en un "+N". */
const perspectivaVariant = (p: string): KapiBadgeVariant => (p === "Participante" ? "neutral" : "info");

const TABS: KapiTabItem[] = [
  { id: "listado", label: "Listado" },
  { id: "badges", label: "Badges" },
  { id: "avatares", label: "Avatares" }
];

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>{children}</div>
);

/** Chips dentro de una celda: en una sola línea, así las filas no crecen de alto. */
const CellRow = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: 8 }}>{children}</div>
);

export const PersonasCardDemo = () => {
  const [tab, setTab] = useState("listado");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [verPersona, setVerPersona] = useState("");

  const rows = useMemo(() => PERSONAS.slice((page - 1) * pageSize, page * pageSize), [page, pageSize]);

  const columns: KapiTableColumn<Persona>[] = [
    {
      key: "nombre",
      label: "Persona",
      width: 240,
      render: (r) => (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <KapiAvatar name={r.nombre} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <strong style={{ fontWeight: 700, color: "var(--kapi-ink)" }}>{r.nombre}</strong>
            <span style={{ fontSize: 12, color: "var(--kapi-muted)" }}>DNI {r.dni}</span>
          </div>
        </div>
      )
    },
    {
      key: "perspectivas",
      label: "Perspectiva",
      width: 160,
      render: (r) => (
        <CellRow>
          {r.perspectivas.slice(0, 2).map((p) => (
            <KapiBadge key={p} variant={perspectivaVariant(p)}>
              {p}
            </KapiBadge>
          ))}
          {r.perspectivas.length > 2 && <KapiBadge size="sm">+{r.perspectivas.length - 2}</KapiBadge>}
        </CellRow>
      )
    },
    {
      key: "especialidades",
      label: "Especialidad",
      flex: true,
      width: 180,
      render: (r) => (
        <CellRow>
          <span>{r.especialidades[0]}</span>
          {r.especialidades.length > 1 && <KapiBadge size="sm">+{r.especialidades.length - 1}</KapiBadge>}
        </CellRow>
      )
    },
    {
      key: "sede",
      label: "Sede",
      width: 140,
      render: (r) => <span style={{ color: "var(--kapi-muted)" }}>{r.sede}</span>
    },
    {
      key: "estado",
      label: "Estado",
      width: 130,
      render: (r) => (
        <KapiBadge variant={ESTADO_VARIANT[r.estado]} dot>
          {r.estado}
        </KapiBadge>
      )
    }
  ];

  return (
    <DemoPage
      title="Personas (estilo card)"
      subtitle="KapiTable con density='card' + los primitivos KapiBadge y KapiAvatar sobre los tokens semánticos."
    >
      <KapiTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones de personas" />
      {tab === "listado" && (
        <DemoCard title="Listado">
          <KapiTable
            keyField="id"
            density="card"
            columns={columns}
            rows={rows}
            maxHeight={640}
            actions={(r) => (
              <KapiButton size="sm" variant="tonal-primary" onClick={() => setVerPersona(r.nombre)}>
                Ver
              </KapiButton>
            )}
            pagination={{
              page,
              pageSize,
              total: PERSONAS.length,
              onPageChange: setPage,
              pageSizeOptions: [10, 20, 50],
              onPageSizeChange: (n) => {
                setPageSize(n);
                setPage(1);
              }
            }}
          />
          {verPersona && <p className="demo-doc">Último evento: ver {verPersona}</p>}
        </DemoCard>
      )}

      {tab === "badges" && (
        <>
          <DemoCard title="KapiBadge · subtle">
            <Row>
              {VARIANTS.map((v) => (
                <KapiBadge key={v} variant={v}>
                  {v}
                </KapiBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiBadge · solid">
            <Row>
              {VARIANTS.map((v) => (
                <KapiBadge key={v} variant={v} tone="solid">
                  {v}
                </KapiBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiBadge · tamaño sm y con punto">
            <Row>
              {VARIANTS.map((v) => (
                <KapiBadge key={v} variant={v} size="sm" dot>
                  {v}
                </KapiBadge>
              ))}
            </Row>
          </DemoCard>
        </>
      )}

      {tab === "avatares" && (
        <>
          <DemoCard title="KapiAvatar · tamaños">
            <Row>
              <KapiAvatar name="Ana Pérez" size="sm" />
              <KapiAvatar name="Ana Pérez" size="md" />
              <KapiAvatar name="Ana Pérez" size="lg" />
              <KapiAvatar name="Ana Pérez" size={64} />
              <KapiAvatar initials="KP" size="lg" color="primary" />
              <KapiAvatar size="md" />
            </Row>
          </DemoCard>

          <DemoCard title="KapiAvatar · color automático por nombre">
            <Row>
              {NOMBRES.map((n) => (
                <KapiAvatar key={n} name={n} />
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiAvatar · color explícito">
            <Row>
              {COLORS.map((c) => (
                <KapiAvatar key={c} name="Ana Pérez" color={c} />
              ))}
            </Row>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
