import { useState } from "react";
import { Plus } from "lucide-react";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyField } from "../../src/components/inputs/CapyField";
import { CapyInput } from "../../src/components/inputs/CapyInput";
import { CapyBadge } from "../../src/components/display/CapyBadge";
import { CapyTag } from "../../src/components/display/CapyTag";
import { CapySwitch } from "../../src/components/inputs/CapySwitch";
import { CapyStat } from "../../src/components/display/CapyStat";
import { CapyTable, type CapyTableColumn } from "../../src/components/data/CapyTable";
import { CapyCard } from "../../src/components/layout/CapyCard";
import { CapyPageHeader } from "../../src/components/layout/CapyPageHeader";
import { CapyGrid } from "../../src/components/layout/CapyGrid";
import { CapyStack } from "../../src/components/layout/CapyStack";
import { CapyCluster } from "../../src/components/layout/CapyCluster";
import { DemoPage } from "./DemoPage";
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
  { id: 1, student: "Ana Pérez", program: "Medicina", status: "Activa", amount: "$ 42.000" },
  { id: 2, student: "Bruno Díaz", program: "Arquitectura", status: "Pendiente", amount: "$ 38.500" },
  { id: 3, student: "Carla Gómez", program: "Derecho", status: "Activa", amount: "$ 35.200" },
  { id: 4, student: "Diego Ruiz", program: "Ingeniería", status: "Baja", amount: "$ 0" }
];

const COARSE_POINTER_QUERY = "(pointer: coarse)";

const STATUS_VARIANT = { Activa: "success", Pendiente: "warning", Baja: "danger" } as const;

const COLUMNS: CapyTableColumn<Enrollment>[] = [
  { key: "student", label: "Alumno", flex: true },
  { key: "program", label: "Carrera", width: 160 },
  {
    key: "status",
    label: "Estado",
    width: 120,
    render: (r) => <CapyBadge variant={STATUS_VARIANT[r.status]}>{r.status}</CapyBadge>
  },
  { key: "amount", label: "Cuota", width: 120, align: "right" }
];

/** Demo de responsividad: el contenido reacciona al ancho del marco (container queries), no de la ventana. */
export const ResponsiveDemo = () => {
  const [width, setWidth] = useState<WidthKey>("mobile");
  const windowIsMobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const coarsePointer = useMediaQuery(COARSE_POINTER_QUERY);
  const [tags, setTags] = useState(["Medicina", "Derecho", "Arquitectura"]);
  const [notify, setNotify] = useState(true);
  const current = WIDTHS.find((w) => w.key === width) ?? WIDTHS[0];

  return (
    <DemoPage
      title="Responsive / Mobile"
      subtitle="Elegí un ancho y mirá cómo se reacomoda el contenido del marco."
    >
      <DemoCard title="Ancho de vista previa">
        <CapyStack gap={12}>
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
                  <CapyButton variant="primary" icon={<Plus size={16} />}>
                    Nueva inscripción
                  </CapyButton>
                </header>

                <CapyGrid className="rd-stats">
                  <CapyStat label="Matriculados" value="1.248" note="+4,2% vs. 2026" tone="success" />
                  <CapyStat label="Pendientes" value="86" note="Falta documentación" tone="warning" />
                  <CapyStat label="Bajas" value="12" note="Últimos 30 días" tone="danger" />
                  <CapyStat label="Cuota media" value="$ 38.900" note="Todas las carreras" />
                </CapyGrid>

                <div className="rd-data">
                  <div className="rd-data__table">
                    <CapyTable columns={COLUMNS} rows={ROWS} />
                  </div>
                  <ul className="rd-data__cards" aria-label="Inscripciones">
                    {ROWS.map((r) => (
                      <li key={r.id} className="rd-card">
                        <div className="rd-card__row">
                          <strong>{r.student}</strong>
                          <CapyBadge variant={STATUS_VARIANT[r.status]}>{r.status}</CapyBadge>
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
                  <CapyField label="Nombre" htmlFor="rd-name">
                    <CapyInput id="rd-name" placeholder="Ana" />
                  </CapyField>
                  <CapyField label="Apellido" htmlFor="rd-surname">
                    <CapyInput id="rd-surname" placeholder="Pérez" />
                  </CapyField>
                </div>
              </div>
            </div>
          </div>
        </CapyStack>
      </DemoCard>

      <DemoCard title="Card, Grid y PageHeader por ancho de contenedor">
        <CapyStack gap={12}>
          <p className="rd-note">
            Mismo marco: <code>CapyPageHeader</code> (bajo 560px las acciones bajan),{" "}
            <code>CapyGrid responsive</code> con 4 columnas (2 bajo 768px, 1 bajo 480px) y{" "}
            <code>CapyCard responsive</code> (bajo 360px apila header y pie).
          </p>
          <div className="rd-stage">
            <div className="rd-frame rd-cq" style={current?.px ? { maxWidth: current.px } : undefined}>
              <CapyPageHeader
                title="Inscripciones 2027"
                subtitle="Resumen del ciclo lectivo"
                sticky={false}
                collapseOnScroll={false}
                actions={
                  <>
                    <CapyButton>Exportar</CapyButton>
                    <CapyButton variant="primary" icon={<Plus size={16} />}>
                      Nueva inscripción
                    </CapyButton>
                  </>
                }
              />
              <CapyGrid responsive cols={4}>
                {["Medicina", "Derecho", "Arquitectura", "Ingeniería"].map((carrera) => (
                  <CapyCard
                    key={carrera}
                    responsive
                    title={carrera}
                    actions={<CapyBadge variant="success">Abierta</CapyBadge>}
                    footer={
                      <>
                        <CapyButton size="sm">Ver</CapyButton>
                        <CapyButton size="sm" variant="primary">
                          Inscribir
                        </CapyButton>
                      </>
                    }
                  >
                    <span className="rd-note">Cupo 120 · 86 inscriptos</span>
                  </CapyCard>
                ))}
              </CapyGrid>
            </div>
          </div>
        </CapyStack>
      </DemoCard>

      <DemoCard title="Hook useMediaQuery (ventana)">
        <p className="rd-note">
          Este indicador mide la <strong>ventana</strong> del navegador, es independiente del marco de arriba.
        </p>
        <p>
          <code>{SHELL_MOBILE_QUERY}</code>{" "}
          <CapyBadge variant={windowIsMobile ? "warning" : "success"}>
            {windowIsMobile ? "Ventana en modo móvil" : "Ventana en modo escritorio"}
          </CapyBadge>
        </p>
      </DemoCard>

      <DemoCard title="Táctil (pointer: coarse)">
        <p className="rd-note">
          Con dedo los objetivos llegan a 44px (<code>--capy-tap</code>): los controles crecen y los íconos
          chicos (quitar tag, cerrar, acciones de fila) suman un área invisible sin cambiar su tamaño visual.
          Probalo con la emulación táctil de DevTools.
        </p>
        <p>
          <code>{COARSE_POINTER_QUERY}</code>{" "}
          <CapyBadge variant={coarsePointer ? "warning" : "success"}>
            {coarsePointer ? "Puntero grueso (táctil)" : "Puntero fino (mouse)"}
          </CapyBadge>
        </p>
        <CapyCluster gap={10} align="center">
          <CapyButton size="sm">Botón sm</CapyButton>
          <CapyButton variant="primary">Botón md</CapyButton>
          <CapySwitch
            aria-label="Notificaciones"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
          />
          {tags.map((t) => (
            <CapyTag key={t} onRemove={() => setTags((prev) => prev.filter((x) => x !== t))}>
              {t}
            </CapyTag>
          ))}
        </CapyCluster>
      </DemoCard>
    </DemoPage>
  );
};
