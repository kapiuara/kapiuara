import { useState } from "react";
import { Plus } from "lucide-react";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { KapiTag } from "../../src/components/display/KapiTag";
import { KapiSwitch } from "../../src/components/inputs/KapiSwitch";
import { KapiStat } from "../../src/components/display/KapiStat";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { KapiCard } from "../../src/components/layout/KapiCard";
import { KapiPageHeader } from "../../src/components/layout/KapiPageHeader";
import { KapiGrid } from "../../src/components/layout/KapiGrid";
import { KapiStack } from "../../src/components/layout/KapiStack";
import { KapiCluster } from "../../src/components/layout/KapiCluster";
import { DemoPage } from "./DemoPage";
import { KapiTabs, type KapiTabItem } from "../../src/components/navigation/KapiTabs";
import { DemoCard } from "./DemoCard";
import "./ResponsiveDemo.css";

type WidthKey = "mobile" | "tablet" | "notebook" | "fluid";

const WIDTHS: ReadonlyArray<{ key: WidthKey; label: string; px: number | null }> = [
  { key: "mobile", label: "Mobile (375px)", px: 375 },
  { key: "tablet", label: "Tablet (768px)", px: 768 },
  { key: "notebook", label: "Notebook (1280px)", px: 1280 },
  { key: "fluid", label: "Fluido (100%)", px: null }
];

type Enrollment = {
  id: number;
  student: string;
  program: string;
  status: "Activa" | "Pendiente" | "Baja";
  amount: string;
};

const ROWS: Enrollment[] = [
  { id: 1, student: "Ana Pérez", program: "Operaciones", status: "Activa", amount: "$ 42.000" },
  { id: 2, student: "Bruno Díaz", program: "Arquitectura", status: "Pendiente", amount: "$ 38.500" },
  { id: 3, student: "Carla Gómez", program: "Legales", status: "Activa", amount: "$ 35.200" },
  { id: 4, student: "Diego Ruiz", program: "Tecnología", status: "Baja", amount: "$ 0" }
];

const COARSE_POINTER_QUERY = "(pointer: coarse)";

const STATUS_VARIANT = { Activa: "success", Pendiente: "warning", Baja: "danger" } as const;

const COLUMNS: KapiTableColumn<Enrollment>[] = [
  { key: "student", label: "Participante", flex: true },
  { key: "program", label: "Especialidad", width: 160 },
  {
    key: "status",
    label: "Estado",
    width: 120,
    render: (r) => <KapiBadge variant={STATUS_VARIANT[r.status]}>{r.status}</KapiBadge>
  },
  { key: "amount", label: "Cuota", width: 120, align: "right" }
];

/** Demo de responsividad: el contenido reacciona al ancho del marco (container queries), no de la ventana. */
type Tab = "contenedor" | "ventana";

const TABS: KapiTabItem<Tab>[] = [
  { id: "contenedor", label: "Por contenedor" },
  { id: "ventana", label: "Ventana y táctil" }
];

export const ResponsiveDemo = () => {
  // El control de ancho queda FUERA de las pestañas: todo lo de abajo depende de él.
  const [tab, setTab] = useState<Tab>("contenedor");
  const [width, setWidth] = useState<WidthKey>("mobile");
  const windowIsMobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const coarsePointer = useMediaQuery(COARSE_POINTER_QUERY);
  const [tags, setTags] = useState(["Operaciones", "Legales", "Arquitectura"]);
  const [notify, setNotify] = useState(true);
  const current = WIDTHS.find((w) => w.key === width) ?? WIDTHS[0];

  return (
    <DemoPage
      title="Responsive / Mobile"
      subtitle="Elegí un ancho y mirá cómo se reacomoda el contenido del marco."
    >
      <DemoCard title="Ancho de vista previa">
        <KapiStack gap={12}>
          <div className="rd-picker" role="radiogroup" aria-label="Ancho de vista previa">
            {WIDTHS.map((w) => (
              <button
                key={w.key}
                type="button"
                role="radio"
                aria-checked={width === w.key}
                className="rd-picker__opt"
                data-active={width === w.key || undefined}
                onClick={() => setWidth(w.key)}
              >
                {w.label}
              </button>
            ))}
          </div>
          <p className="rd-note">
            El marco usa <code>container-type: inline-size</code> y las reglas <code>@container</code>: el
            contenido responde al ancho del marco, no al de la ventana.
          </p>
          <div className="rd-stage">
            <div className="rd-frame" style={current?.px ? { maxWidth: current.px } : undefined}>
              <div className="rd-app">
                <header className="rd-app__head">
                  <div>
                    <h3 className="rd-app__title">Inscripciones 2027</h3>
                    <p className="rd-note">Resumen del ciclo lectivo</p>
                  </div>
                  <KapiButton variant="primary" icon={<Plus size={16} />}>
                    Nueva inscripción
                  </KapiButton>
                </header>

                <KapiGrid className="rd-stats">
                  <KapiStat label="Inscriptos" value="1.248" note="+4,2% vs. 2026" tone="success" />
                  <KapiStat label="Pendientes" value="86" note="Falta documentación" tone="warning" />
                  <KapiStat label="Bajas" value="12" note="Últimos 30 días" tone="danger" />
                  <KapiStat label="Cuota media" value="$ 38.900" note="Todas las especialidades" />
                </KapiGrid>

                <div className="rd-data">
                  <div className="rd-data__table">
                    <KapiTable columns={COLUMNS} rows={ROWS} />
                  </div>
                  <ul className="rd-data__cards" aria-label="Inscripciones">
                    {ROWS.map((r) => (
                      <li key={r.id} className="rd-card">
                        <div className="rd-card__row">
                          <strong>{r.student}</strong>
                          <KapiBadge variant={STATUS_VARIANT[r.status]}>{r.status}</KapiBadge>
                        </div>
                        <div className="rd-card__row rd-note">
                          <span>{r.program}</span>
                          <span>{r.amount}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rd-form">
                  <KapiField label="Nombre" htmlFor="rd-name">
                    <KapiInput id="rd-name" placeholder="Ana" />
                  </KapiField>
                  <KapiField label="Apellido" htmlFor="rd-surname">
                    <KapiInput id="rd-surname" placeholder="Pérez" />
                  </KapiField>
                </div>
              </div>
            </div>
          </div>
        </KapiStack>
      </DemoCard>

      <KapiTabs tabs={TABS} value={tab} onChange={setTab} aria-label="Qué mide el responsive" />
      {tab === "contenedor" && (
        <DemoCard title="Card, Grid y PageHeader por ancho de contenedor">
          <KapiStack gap={12}>
            <p className="rd-note">
              Mismo marco: <code>KapiPageHeader</code> (bajo 560px las acciones bajan),{" "}
              <code>KapiGrid responsive</code> con 4 columnas (2 bajo 768px, 1 bajo 480px) y{" "}
              <code>KapiCard responsive</code> (bajo 360px apila header y pie).
            </p>
            <div className="rd-stage">
              <div className="rd-frame rd-cq" style={current?.px ? { maxWidth: current.px } : undefined}>
                <KapiPageHeader
                  title="Inscripciones 2027"
                  subtitle="Resumen del ciclo lectivo"
                  sticky={false}
                  collapseOnScroll={false}
                  actions={
                    <>
                      <KapiButton>Exportar</KapiButton>
                      <KapiButton variant="primary" icon={<Plus size={16} />}>
                        Nueva inscripción
                      </KapiButton>
                    </>
                  }
                />
                <KapiGrid responsive cols={4}>
                  {["Operaciones", "Legales", "Arquitectura", "Tecnología"].map((especialidad) => (
                    <KapiCard
                      key={especialidad}
                      responsive
                      title={especialidad}
                      actions={<KapiBadge variant="success">Abierta</KapiBadge>}
                      footer={
                        <>
                          <KapiButton size="sm">Ver</KapiButton>
                          <KapiButton size="sm" variant="primary">
                            Inscribir
                          </KapiButton>
                        </>
                      }
                    >
                      <span className="rd-note">Cupo 120 · 86 inscriptos</span>
                    </KapiCard>
                  ))}
                </KapiGrid>
              </div>
            </div>
          </KapiStack>
        </DemoCard>
      )}

      {tab === "ventana" && (
        <>
          <DemoCard title="Hook useMediaQuery (ventana)">
            <p className="rd-note">
              Este indicador mide la <strong>ventana</strong> del navegador, es independiente del marco de
              arriba.
            </p>
            <p>
              <code>{SHELL_MOBILE_QUERY}</code>{" "}
              <KapiBadge variant={windowIsMobile ? "warning" : "success"}>
                {windowIsMobile ? "Ventana en modo móvil" : "Ventana en modo escritorio"}
              </KapiBadge>
            </p>
          </DemoCard>

          <DemoCard title="Táctil (pointer: coarse)">
            <p className="rd-note">
              Con dedo los objetivos llegan a 44px (<code>--kapi-tap</code>): los controles crecen y los
              íconos chicos (quitar tag, cerrar, acciones de fila) suman un área invisible sin cambiar su
              tamaño visual. Probalo con la emulación táctil de DevTools.
            </p>
            <p>
              <code>{COARSE_POINTER_QUERY}</code>{" "}
              <KapiBadge variant={coarsePointer ? "warning" : "success"}>
                {coarsePointer ? "Puntero grueso (táctil)" : "Puntero fino (mouse)"}
              </KapiBadge>
            </p>
            <KapiCluster gap={10} align="center">
              <KapiButton size="sm">Botón sm</KapiButton>
              <KapiButton variant="primary">Botón md</KapiButton>
              <KapiSwitch
                aria-label="Notificaciones"
                checked={notify}
                onChange={(e) => setNotify(e.target.checked)}
              />
              {tags.map((t) => (
                <KapiTag key={t} onRemove={() => setTags((prev) => prev.filter((x) => x !== t))}>
                  {t}
                </KapiTag>
              ))}
            </KapiCluster>
          </DemoCard>
        </>
      )}
    </DemoPage>
  );
};
