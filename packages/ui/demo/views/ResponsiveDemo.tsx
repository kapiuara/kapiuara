import { useState } from "react";
import { Plus } from "lucide-react";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraField } from "../../src/components/inputs/KapiuaraField";
import { KapiuaraInput } from "../../src/components/inputs/KapiuaraInput";
import { KapiuaraBadge } from "../../src/components/display/KapiuaraBadge";
import { KapiuaraTag } from "../../src/components/display/KapiuaraTag";
import { KapiuaraSwitch } from "../../src/components/inputs/KapiuaraSwitch";
import { KapiuaraStat } from "../../src/components/display/KapiuaraStat";
import { KapiuaraTable, type KapiuaraTableColumn } from "../../src/components/data/KapiuaraTable";
import { KapiuaraCard } from "../../src/components/layout/KapiuaraCard";
import { KapiuaraPageHeader } from "../../src/components/layout/KapiuaraPageHeader";
import { KapiuaraGrid } from "../../src/components/layout/KapiuaraGrid";
import { KapiuaraStack } from "../../src/components/layout/KapiuaraStack";
import { KapiuaraCluster } from "../../src/components/layout/KapiuaraCluster";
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

const COLUMNS: KapiuaraTableColumn<Enrollment>[] = [
  { key: "student", label: "Alumno", flex: true },
  { key: "program", label: "Carrera", width: 160 },
  {
    key: "status",
    label: "Estado",
    width: 120,
    render: (r) => <KapiuaraBadge variant={STATUS_VARIANT[r.status]}>{r.status}</KapiuaraBadge>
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
        <KapiuaraStack gap={12}>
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
                  <KapiuaraButton variant="primary" icon={<Plus size={16} />}>
                    Nueva inscripción
                  </KapiuaraButton>
                </header>

                <KapiuaraGrid className="rd-stats">
                  <KapiuaraStat label="Matriculados" value="1.248" note="+4,2% vs. 2026" tone="success" />
                  <KapiuaraStat label="Pendientes" value="86" note="Falta documentación" tone="warning" />
                  <KapiuaraStat label="Bajas" value="12" note="Últimos 30 días" tone="danger" />
                  <KapiuaraStat label="Cuota media" value="$ 38.900" note="Todas las carreras" />
                </KapiuaraGrid>

                <div className="rd-data">
                  <div className="rd-data__table">
                    <KapiuaraTable columns={COLUMNS} rows={ROWS} />
                  </div>
                  <ul className="rd-data__cards" aria-label="Inscripciones">
                    {ROWS.map((r) => (
                      <li key={r.id} className="rd-card">
                        <div className="rd-card__row">
                          <strong>{r.student}</strong>
                          <KapiuaraBadge variant={STATUS_VARIANT[r.status]}>{r.status}</KapiuaraBadge>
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
                  <KapiuaraField label="Nombre" htmlFor="rd-name">
                    <KapiuaraInput id="rd-name" placeholder="Ana" />
                  </KapiuaraField>
                  <KapiuaraField label="Apellido" htmlFor="rd-surname">
                    <KapiuaraInput id="rd-surname" placeholder="Pérez" />
                  </KapiuaraField>
                </div>
              </div>
            </div>
          </div>
        </KapiuaraStack>
      </DemoCard>

      <DemoCard title="Card, Grid y PageHeader por ancho de contenedor">
        <KapiuaraStack gap={12}>
          <p className="rd-note">
            Mismo marco: <code>KapiuaraPageHeader</code> (bajo 560px las acciones bajan),{" "}
            <code>KapiuaraGrid responsive</code> con 4 columnas (2 bajo 768px, 1 bajo 480px) y{" "}
            <code>KapiuaraCard responsive</code> (bajo 360px apila header y pie).
          </p>
          <div className="rd-stage">
            <div className="rd-frame rd-cq" style={current?.px ? { maxWidth: current.px } : undefined}>
              <KapiuaraPageHeader
                title="Inscripciones 2027"
                subtitle="Resumen del ciclo lectivo"
                sticky={false}
                collapseOnScroll={false}
                actions={
                  <>
                    <KapiuaraButton>Exportar</KapiuaraButton>
                    <KapiuaraButton variant="primary" icon={<Plus size={16} />}>
                      Nueva inscripción
                    </KapiuaraButton>
                  </>
                }
              />
              <KapiuaraGrid responsive cols={4}>
                {["Medicina", "Derecho", "Arquitectura", "Ingeniería"].map((carrera) => (
                  <KapiuaraCard
                    key={carrera}
                    responsive
                    title={carrera}
                    actions={<KapiuaraBadge variant="success">Abierta</KapiuaraBadge>}
                    footer={
                      <>
                        <KapiuaraButton size="sm">Ver</KapiuaraButton>
                        <KapiuaraButton size="sm" variant="primary">
                          Inscribir
                        </KapiuaraButton>
                      </>
                    }
                  >
                    <span className="rd-note">Cupo 120 · 86 inscriptos</span>
                  </KapiuaraCard>
                ))}
              </KapiuaraGrid>
            </div>
          </div>
        </KapiuaraStack>
      </DemoCard>

      <DemoCard title="Hook useMediaQuery (ventana)">
        <p className="rd-note">
          Este indicador mide la <strong>ventana</strong> del navegador, es independiente del marco de arriba.
        </p>
        <p>
          <code>{SHELL_MOBILE_QUERY}</code>{" "}
          <KapiuaraBadge variant={windowIsMobile ? "warning" : "success"}>
            {windowIsMobile ? "Ventana en modo móvil" : "Ventana en modo escritorio"}
          </KapiuaraBadge>
        </p>
      </DemoCard>

      <DemoCard title="Táctil (pointer: coarse)">
        <p className="rd-note">
          Con dedo los objetivos llegan a 44px (<code>--kapiuara-tap</code>): los controles crecen y los
          íconos chicos (quitar tag, cerrar, acciones de fila) suman un área invisible sin cambiar su tamaño
          visual. Probalo con la emulación táctil de DevTools.
        </p>
        <p>
          <code>{COARSE_POINTER_QUERY}</code>{" "}
          <KapiuaraBadge variant={coarsePointer ? "warning" : "success"}>
            {coarsePointer ? "Puntero grueso (táctil)" : "Puntero fino (mouse)"}
          </KapiuaraBadge>
        </p>
        <KapiuaraCluster gap={10} align="center">
          <KapiuaraButton size="sm">Botón sm</KapiuaraButton>
          <KapiuaraButton variant="primary">Botón md</KapiuaraButton>
          <KapiuaraSwitch
            aria-label="Notificaciones"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
          />
          {tags.map((t) => (
            <KapiuaraTag key={t} onRemove={() => setTags((prev) => prev.filter((x) => x !== t))}>
              {t}
            </KapiuaraTag>
          ))}
        </KapiuaraCluster>
      </DemoCard>
    </DemoPage>
  );
};
