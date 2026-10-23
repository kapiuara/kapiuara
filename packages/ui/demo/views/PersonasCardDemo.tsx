import { useMemo, useState, type ReactNode } from "react";
import {
  KapiuaraAvatar,
  KapiuaraBadge,
  KapiuaraButton,
  KapiuaraTable,
  type KapiuaraTableColumn,
  type KapiuaraAvatarColor,
  type KapiuaraBadgeVariant
} from "@kapiuara/ui";
import { KapiuaraTabs, type KapiuaraTabItem } from "../../src/components/navigation/KapiuaraTabs";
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

const ESTADO_VARIANT: Record<Estado, KapiuaraBadgeVariant> = {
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

const VARIANTS: KapiuaraBadgeVariant[] = ["neutral", "primary", "success", "info", "warning", "danger"];
const COLORS: KapiuaraAvatarColor[] = ["auto", ...VARIANTS];

/** Primera perspectiva con su variante; el resto se resume en un "+N". */
const perspectivaVariant = (p: string): KapiuaraBadgeVariant => (p === "Alumno" ? "neutral" : "info");

const TABS: KapiuaraTabItem[] = [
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

  const columns: KapiuaraTableColumn<Persona>[] = [
    {
      key: "nombre",
      label: "Persona",
      width: 240,
      render: (r) => (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <KapiuaraAvatar name={r.nombre} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <strong style={{ fontWeight: 700, color: "var(--kapiuara-ink)" }}>{r.nombre}</strong>
            <span style={{ fontSize: 12, color: "var(--kapiuara-muted)" }}>DNI {r.dni}</span>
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
            <KapiuaraBadge key={p} variant={perspectivaVariant(p)}>
              {p}
            </KapiuaraBadge>
          ))}
          {r.perspectivas.length > 2 && <KapiuaraBadge size="sm">+{r.perspectivas.length - 2}</KapiuaraBadge>}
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
          {r.carreras.length > 1 && <KapiuaraBadge size="sm">+{r.carreras.length - 1}</KapiuaraBadge>}
        </CellRow>
      )
    },
    {
      key: "sede",
      label: "Sede",
      width: 140,
      render: (r) => <span style={{ color: "var(--kapiuara-muted)" }}>{r.sede}</span>
    },
    {
      key: "estado",
      label: "Estado",
      width: 130,
      render: (r) => (
        <KapiuaraBadge variant={ESTADO_VARIANT[r.estado]} dot>
          {r.estado}
        </KapiuaraBadge>
      )
    }
  ];

  return (
    <DemoPage
      title="Personas (estilo card)"
      subtitle="KapiuaraTable con density='card' + los primitivos KapiuaraBadge y KapiuaraAvatar sobre los tokens semánticos."
    >
      <KapiuaraTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Secciones de personas" />
      {tab === "listado" && (
        <DemoCard title="Listado">
          <KapiuaraTable
            keyField="id"
            density="card"
            columns={columns}
            rows={rows}
            maxHeight={640}
            actions={(r) => (
              <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => setVerPersona(r.nombre)}>
                Ver
              </KapiuaraButton>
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
          <DemoCard title="KapiuaraBadge · subtle">
            <Row>
              {VARIANTS.map((v) => (
                <KapiuaraBadge key={v} variant={v}>
                  {v}
                </KapiuaraBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiuaraBadge · solid">
            <Row>
              {VARIANTS.map((v) => (
                <KapiuaraBadge key={v} variant={v} tone="solid">
                  {v}
                </KapiuaraBadge>
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiuaraBadge · tamaño sm y con punto">
            <Row>
              {VARIANTS.map((v) => (
                <KapiuaraBadge key={v} variant={v} size="sm" dot>
                  {v}
                </KapiuaraBadge>
              ))}
            </Row>
          </DemoCard>
        </>
      )}

      {tab === "avatares" && (
        <>
          <DemoCard title="KapiuaraAvatar · tamaños">
            <Row>
              <KapiuaraAvatar name="Ana Pérez" size="sm" />
              <KapiuaraAvatar name="Ana Pérez" size="md" />
              <KapiuaraAvatar name="Ana Pérez" size="lg" />
              <KapiuaraAvatar name="Ana Pérez" size={64} />
              <KapiuaraAvatar initials="UCU" size="lg" color="primary" />
              <KapiuaraAvatar size="md" />
            </Row>
          </DemoCard>

          <DemoCard title="KapiuaraAvatar · color automático por nombre">
            <Row>
              {NOMBRES.map((n) => (
                <KapiuaraAvatar key={n} name={n} />
              ))}
            </Row>
          </DemoCard>

          <DemoCard title="KapiuaraAvatar · color explícito">
            <Row>
              {COLORS.map((c) => (
                <KapiuaraAvatar key={c} name="Ana Pérez" color={c} />
              ))}
            </Row>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
