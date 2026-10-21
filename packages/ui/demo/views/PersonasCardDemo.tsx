import { useMemo, useState, type ReactNode } from "react";
import {
  CapyAvatar,
  CapyBadge,
  CapyButton,
  CapyTable,
  type CapyTableColumn,
  type CapyAvatarColor,
  type CapyBadgeVariant
} from "@capy/ui";
import { CapyTabs, type CapyTabItem } from "../../src/components/navigation/CapyTabs";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Estado = "Activo" | "Egresado" | "Suspendido" | "Baja";

type Persona = {
  id: number;
  nombre: string;
  dni: string;
  perspectivas: string[];
  carreras: string[];
  sede: string;
  estado: Estado;
};

const ESTADO_VARIANT: Record<Estado, CapyBadgeVariant> = {
  Activo: "success",
  Egresado: "info",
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
const CARRERAS = ["Medicina", "Arquitectura", "Derecho", "Ingeniería", "Psicología"];
const SEDES = ["Montevideo", "Salto", "Maldonado", "Rivera"];
const ESTADOS: Estado[] = ["Activo", "Activo", "Egresado", "Suspendido", "Activo", "Baja"];
const PERSPECTIVAS = [["Alumno"], ["Alumno", "Agente"], ["Agente"], ["Alumno", "Agente", "Docente"]];

const PERSONAS: Persona[] = Array.from({ length: 22 }, (_, i) => ({
  id: i + 1,
  nombre: `${NOMBRES[i % NOMBRES.length] ?? ""}${i >= NOMBRES.length ? " Jr." : ""}`,
  dni: `${(3_000_000 + i * 187_341).toLocaleString("es-UY").replace(/,/g, ".")}-${i % 10}`,
  perspectivas: PERSPECTIVAS[i % PERSPECTIVAS.length] ?? [],
  carreras: Array.from(
    { length: 1 + (i % 3 === 0 ? 1 : 0) },
    (_, k) => CARRERAS[(i + k) % CARRERAS.length] ?? ""
  ),
  sede: SEDES[i % SEDES.length] ?? "",
  estado: ESTADOS[i % ESTADOS.length] ?? "Activo"
}));

const VARIANTS: CapyBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];
const COLORS: CapyAvatarColor[] = ["auto", ...VARIANTS];

/** Primera perspectiva con su variante; el resto se resume en un "+N". */
const perspectivaVariant = (p: string): CapyBadgeVariant => (p === "Alumno" ? "neutral" : "info");

const TABS: CapyTabItem[] = [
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

  const columns: CapyTableColumn<Persona>[] = [
    {
      key: "nombre",
      label: "Persona",
      width: 240,
      render: (r) => (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <CapyAvatar name={r.nombre} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <strong style={{ fontWeight: 700, color: "var(--capy-ink)" }}>{r.nombre}</strong>
            <span style={{ fontSize: 12, color: "var(--capy-muted)" }}>DNI {r.dni}</span>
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
            <CapyBadge key={p} variant={perspectivaVariant(p)}>
              {p}
            </CapyBadge>
          ))}
          {r.perspectivas.length > 2 && <CapyBadge size="sm">+{r.perspectivas.length - 2}</CapyBadge>}
        </CellRow>
      )
    },
    {
      key: "carreras",
      label: "Carrera",
      flex: true,
      width: 180,
      render: (r) => (
        <CellRow>
          <span>{r.carreras[0]}</span>
          {r.carreras.length > 1 && <CapyBadge size="sm">+{r.carreras.length - 1}</CapyBadge>}
        </CellRow>
      )
    },
    {
      key: "sede",
      label: "Sede",
      width: 140,
      render: (r) => <span style={{ color: "var(--capy-muted)" }}>{r.sede}</span>
    },
    {
      key: "estado",
      label: "Estado",
      width: 130,
      render: (r) => (
        <CapyBadge variant={ESTADO_VARIANT[r.estado]} dot>
          {r.estado}
        </CapyBadge>
      )
    }
  ];

  return (
    <DemoPage
      title="Personas (estilo card)"
      subtitle="CapyTable con density='card' + los primitivos CapyBadge y CapyAvatar sobre los tokens semánticos."
    >
      <CapyTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones de personas" />
      {tab === "listado" && (
        <DemoCard title="Listado">
          <CapyTable
            keyField="id"
            density="card"
            columns={columns}
            rows={rows}
            maxHeight={640}
            actions={(r) => (
              <CapyButton size="sm" variant="tonal-primary" onClick={() => setVerPersona(r.nombre)}>
                Ver
              </CapyButton>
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
          <DemoCard title="CapyBadge · subtle">
            <Row>
              {VARIANTS.map((v) => (
                <CapyBadge key={v} variant={v}>
                  {v}
                </CapyBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="CapyBadge · solid">
            <Row>
              {VARIANTS.map((v) => (
                <CapyBadge key={v} variant={v} tone="solid">
                  {v}
                </CapyBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="CapyBadge · tamaño sm y con punto">
            <Row>
              {VARIANTS.map((v) => (
                <CapyBadge key={v} variant={v} size="sm" dot>
                  {v}
                </CapyBadge>
              ))}
            </Row>
          </DemoCard>
        </>
      )}

      {tab === "avatares" && (
        <>
          <DemoCard title="CapyAvatar · tamaños">
            <Row>
              <CapyAvatar name="Ana Pérez" size="sm" />
              <CapyAvatar name="Ana Pérez" size="md" />
              <CapyAvatar name="Ana Pérez" size="lg" />
              <CapyAvatar name="Ana Pérez" size={64} />
              <CapyAvatar initials="UCU" size="lg" color="primary" />
              <CapyAvatar size="md" />
            </Row>
          </DemoCard>

          <DemoCard title="CapyAvatar · color automático por nombre">
            <Row>
              {NOMBRES.map((n) => (
                <CapyAvatar key={n} name={n} />
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="CapyAvatar · color explícito">
            <Row>
              {COLORS.map((c) => (
                <CapyAvatar key={c} name="Ana Pérez" color={c} />
              ))}
            </Row>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
