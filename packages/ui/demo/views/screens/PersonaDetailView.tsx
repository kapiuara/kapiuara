import { Fragment, useState, type ReactNode } from "react";
import { ChevronLeft, Info } from "lucide-react";
import {
  KapiuaraButton,
  KapiuaraConfirm,
  KapiuaraIconButton,
  KapiuaraModal,
  kapiuaraToast
} from "@kapiuara/ui";
import type { PersonaDetalle, Tone } from "../mock/types";
import { CarreraPanel } from "./CarreraPanel";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import { Pill } from "./shared";
import "./screens.css";

const TABS = [
  "Resumen",
  "Inscripciones",
  "Historial",
  "Plan de estudio",
  "Aranceles",
  "Documentación"
] as const;
type Tab = (typeof TABS)[number];

const PanelCard = ({
  title,
  badge,
  action,
  className = "",
  children
}: {
  title: string;
  badge?: { tone: Tone; text: string };
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <div className={`kapiuara-card kapiuara-panelcard ${className}`.trim()}>
    <div className="kapiuara-panelcard__head">
      <span>{title}</span>
      {badge && <Pill tone={badge.tone}>{badge.text}</Pill>}
      {action}
    </div>
    {children}
  </div>
);

/** Lista con divisores entre ítems. */
const Divided = <T,>({
  items,
  render,
  tight = false
}: {
  items: ReadonlyArray<T>;
  render: (item: T) => ReactNode;
  tight?: boolean;
}) => (
  <div className={`scr__list${tight ? " scr__list--tight" : ""}`}>
    {items.map((it, i) => (
      <Fragment key={i}>
        {i > 0 && <div className="kapiuara-divider" />}
        {render(it)}
      </Fragment>
    ))}
  </div>
);

const Resumen = ({ d, onHistorial }: { d: PersonaDetalle; onHistorial: () => void }) => (
  <div className="kapiuara-grid2x2">
    <PanelCard title="Materias en curso" badge={{ tone: "primary", text: String(d.materiasEnCurso.length) }}>
      <Divided
        items={d.materiasEnCurso}
        render={(m) => (
          <div>
            <div className="kapiuara-strong">{m.nombre}</div>
            <div className="kapiuara-muted">{m.detalle}</div>
          </div>
        )}
      />
    </PanelCard>
    <PanelCard title="Próximas mesas" badge={{ tone: "warning", text: String(d.proximasMesas.length) }}>
      <Divided
        items={d.proximasMesas}
        render={(m) => (
          <div className="kapiuara-row">
            <div>
              <div className="kapiuara-strong">{m.nombre}</div>
              <div className="kapiuara-muted">{m.fecha}</div>
            </div>
            <Pill tone={m.tone}>{m.estado}</Pill>
          </div>
        )}
      />
    </PanelCard>
    <PanelCard
      title="Últimas calificaciones"
      action={
        <button type="button" className="kapiuara-link" onClick={onHistorial}>
          Ver historial
        </button>
      }
    >
      <Divided
        tight
        items={d.ultimasCalificaciones}
        render={(c) => (
          <div className="kapiuara-row">
            <span className="kapiuara-strong scr__fs13">{c.materia}</span>
            <span className={`scr__grade scr__grade--${c.tone}`}>
              <b>{c.nota}</b>
              <Pill tone={c.tone}>{c.estado}</Pill>
            </span>
          </div>
        )}
      />
    </PanelCard>
    <PanelCard title="Última actividad">
      <div className="kapiuara-stacklist kapiuara-stacklist--muted scr__list--tight">
        {d.ultimaActividad.map((a) => (
          <div key={a}>{a}</div>
        ))}
      </div>
    </PanelCard>
  </div>
);

/** Celda "materia + subtítulo" de las tablas de inscripciones. */
const TwoLine = ({ main, sub }: { main: string; sub: string }) => (
  <div>
    <div className="kapiuara-strong">{main}</div>
    <div className="kapiuara-muted scr__fs11">{sub}</div>
  </div>
);

const Inscripciones = ({ d, onBaja }: { d: PersonaDetalle; onBaja: (nombre: string) => void }) => (
  <div className="scr-detail__stack">
    <div className="scr-detail__period">
      <div className="kapiuara-btn scr-detail__periodbtn">
        <span className="kapiuara-muted">Período</span>
        <span className="scr-detail__periodval">2026 · 2º cuat.</span>
      </div>
      <span className="kapiuara-muted">Para inscribir usá las acciones del panel de la carrera →</span>
    </div>

    <PanelCard
      title="Cursado · materias inscriptas"
      badge={{ tone: "primary", text: String(d.cursado.length) }}
    >
      <div className="kapiuara-tbl__head">
        <span>Materia</span>
        <span>Comisión</span>
        <span>Horario</span>
        <span>Estado</span>
        <span />
      </div>
      <div className="kapiuara-tbl">
        {d.cursado.map((c) => (
          <div key={c.id} className="kapiuara-tbl__row">
            <TwoLine main={c.materia} sub={c.anio} />
            <span className="kapiuara-strong scr__fs13">{c.comision}</span>
            <span className="kapiuara-muted scr__fs13">{c.horario}</span>
            <span>
              <Pill tone={c.tone}>{c.estado}</Pill>
            </span>
            <button
              type="button"
              className="kapiuara-link scr-link--danger"
              onClick={() => onBaja(c.materia)}
            >
              Dar de baja
            </button>
          </div>
        ))}
      </div>
    </PanelCard>

    <PanelCard title="Mesas de examen" badge={{ tone: "warning", text: String(d.mesas.length) }}>
      <div className="kapiuara-tbl__head">
        <span>Materia</span>
        <span>Fecha</span>
        <span>Turno</span>
        <span>Estado</span>
        <span />
      </div>
      <div className="kapiuara-tbl">
        {d.mesas.map((m) => (
          <div key={m.id} className="kapiuara-tbl__row">
            <TwoLine main={m.materia} sub={m.tipo} />
            <span className="kapiuara-strong scr__fs13">{m.fecha}</span>
            <span className="kapiuara-muted scr__fs13">{m.turno}</span>
            <span>
              <Pill tone={m.tone}>{m.estado}</Pill>
            </span>
            <button
              type="button"
              className={`kapiuara-link${m.accionDanger ? " scr-link--danger" : ""}`}
              onClick={() =>
                m.accionDanger ? onBaja(m.materia) : kapiuaraToast.info(`${m.accion} ${m.materia} (demo)`)
              }
            >
              {m.accion}
            </button>
          </div>
        ))}
      </div>
    </PanelCard>
  </div>
);

const Historial = ({ d }: { d: PersonaDetalle }) => (
  <PanelCard title="Historial académico y administrativo" className="scr-detail__narrow">
    <div className="scr-tl">
      {d.historial.map((e) => (
        <div key={e.fecha + e.texto} className="scr-tl__item">
          <div className="scr-tl__rail">
            <span className={`kapiuara-tl-dot scr-tl__dot--${e.tone}`} />
            <span className="kapiuara-tl-line" />
          </div>
          <div className="scr-tl__body">
            <div className="kapiuara-strong scr__fs135">{e.texto}</div>
            <div className="kapiuara-muted scr__fs115">{e.fecha}</div>
          </div>
        </div>
      ))}
    </div>
  </PanelCard>
);

const PlanEstudio = ({ d }: { d: PersonaDetalle }) => (
  <div className="scr-detail__stack">
    {d.planEstudio.map((g) => (
      <PanelCard key={g.anio} title={g.anio} badge={{ tone: "primary", text: String(g.materias.length) }}>
        <div className="scr-plan__rows">
          {g.materias.map((m) => (
            <div key={m.nombre} className="kapiuara-row scr-plan__row">
              <span className="kapiuara-strong scr__fs135">{m.nombre}</span>
              <Pill tone={m.tone}>{m.estado}</Pill>
            </div>
          ))}
        </div>
      </PanelCard>
    ))}
  </div>
);

const Kpi = ({ label, valor, nota, tone }: { label: string; valor: string; nota: string; tone?: Tone }) => (
  <div className="kapiuara-card scr-kpi">
    <div className="kapiuara-ct">{label}</div>
    <div className={`scr-kpi__v${tone ? ` scr-tone--${tone}` : ""}`}>{valor}</div>
    <div className="kapiuara-muted">{nota}</div>
  </div>
);

const Aranceles = ({ d }: { d: PersonaDetalle }) => {
  const a = d.aranceles;
  return (
    <div className="scr-detail__stack">
      <div className="scr-detail__kpis">
        <Kpi label="Saldo actual" valor={a.saldo} nota="sin deuda vencida" tone="success" />
        <Kpi label="Próxima cuota" valor={a.proxima} nota={`vence ${a.vence}`} />
        <Kpi label="Plan de pago" valor={a.plan} nota="arancel 2026" />
      </div>
      <PanelCard
        title="Cuotas 2026"
        action={
          <button type="button" className="kapiuara-link">
            Descargar cuenta cte.
          </button>
        }
      >
        <div className="kapiuara-tbl__head scr-cols--cuotas">
          <span>Concepto</span>
          <span>Vencimiento</span>
          <span>Importe</span>
          <span>Estado</span>
          <span />
        </div>
        <div className="kapiuara-tbl">
          {a.cuotas.map((c) => (
            <div key={c.concepto} className="kapiuara-tbl__row scr-cols--cuotas">
              <span className="kapiuara-strong">{c.concepto}</span>
              <span className="kapiuara-muted scr__fs13">{c.vto}</span>
              <span className="kapiuara-strong scr__fs13">{c.importe}</span>
              <span>
                <Pill tone={c.tone}>{c.estado}</Pill>
              </span>
              {c.accion ? (
                <button type="button" className="kapiuara-link">
                  {c.accion}
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
};

const Documentacion = ({ d }: { d: PersonaDetalle }) => {
  const pendientes = d.documentacion.filter((x) => x.tone === "warning").length;
  return (
    <PanelCard
      title="Documentación"
      badge={{ tone: "warning", text: `${pendientes} pendiente${pendientes === 1 ? "" : "s"}` }}
      className="scr-detail__narrow"
    >
      <div className="kapiuara-tbl__head scr-cols--docs">
        <span>Documento</span>
        <span>Estado</span>
        <span>Fecha</span>
        <span />
      </div>
      <div className="kapiuara-tbl">
        {d.documentacion.map((x) => (
          <div key={x.doc} className="kapiuara-tbl__row scr-cols--docs">
            <span className="kapiuara-strong">{x.doc}</span>
            <span>
              <Pill tone={x.tone}>{x.estado}</Pill>
            </span>
            <span className="kapiuara-muted scr__fs13">{x.fecha}</span>
            <button type="button" className="kapiuara-link">
              Ver
            </button>
          </div>
        ))}
      </div>
    </PanelCard>
  );
};

const MATERIAS_HABILITADAS = [
  { id: "fin1", nombre: "Finanzas I", com: "Com. A · Vie 18:00", ok: true },
  { id: "cos", nombre: "Costos", com: "Com. A · Mar 20:00", ok: true },
  { id: "imp1", nombre: "Impuestos I", com: "Com. B · Jue 19:00", ok: false }
];

const InscribirModal = ({
  tipo,
  subtitle,
  onClose
}: {
  tipo: "materia" | "mesa";
  subtitle: string;
  onClose: () => void;
}) => {
  const [sel, setSel] = useState<string[]>(["fin1", "cos"]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const confirmar = () => {
    kapiuaraToast.success(`Inscripción confirmada (${sel.length})`);
    onClose();
  };

  return (
    <KapiuaraModal
      open
      title={tipo === "materia" ? "Inscribir a materia" : "Inscribir a mesa"}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <KapiuaraButton onClick={onClose}>Cancelar</KapiuaraButton>
          <KapiuaraButton variant="primary" onClick={confirmar}>
            Confirmar inscripción ({sel.length})
          </KapiuaraButton>
        </>
      }
    >
      <div className="kapiuara-ct">Habilitadas para cursar</div>
      <div className="scr-detail__stack">
        {MATERIAS_HABILITADAS.map((m) => (
          <div key={m.id} className={`kapiuara-mrow${sel.includes(m.id) ? " kapiuara-mrow--on" : ""}`}>
            <input
              type="checkbox"
              className="scr-modal__check"
              checked={sel.includes(m.id)}
              onChange={() => toggle(m.id)}
              aria-label={m.nombre}
            />
            <div>
              <div className="kapiuara-strong">{m.nombre}</div>
              <div className={`scr-modal__corr scr-tone--${m.ok ? "success" : "warning"}`}>
                {m.ok ? "● Correlativas OK" : "Requiere correlativa"}
              </div>
            </div>
            <div className="kapiuara-msel">{m.com}</div>
            <span className="kapiuara-muted scr-modal__year">3º año</span>
          </div>
        ))}
        <div className="scr-modal__note">
          <Info size={17} strokeWidth={2} />
          <span>
            No hay choques de horario. Se registran en el período 2026 · 2º. Sin deuda que bloquee la
            inscripción.
          </span>
        </div>
      </div>
    </KapiuaraModal>
  );
};

const Content = ({ d, ctx }: { d: PersonaDetalle; ctx: ScreenCtx }) => {
  const [tab, setTab] = useState<Tab>("Resumen");
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [modal, setModal] = useState<"materia" | "mesa" | null>(null);
  const [baja, setBaja] = useState<string | null>(null);
  const carrera = d.carreras.find((c) => c.activa)?.nombre ?? "Sin carrera asignada";

  return (
    <div className="scr">
      <div className="scr__head">
        <div className="scr__crumb kapiuara-breadcrumb">
          <button type="button" className="kapiuara-link" onClick={() => ctx.go(SCREEN_GROUP, "personas")}>
            <ChevronLeft size={14} strokeWidth={2.4} />
            Personas
          </button>
          · {d.persona.nombre} · <b>{carrera}</b>
        </div>
        <div className="scr__railtoggle">{ctx.railToggle}</div>
      </div>

      <div className="kapiuara-card kapiuara-personhead scr__person-head">
        <div className="kapiuara-personhead__avatar">{d.persona.ini}</div>
        <div className="kapiuara-personhead__txt">
          <div className="scr__namerow">
            <span className="kapiuara-personhead__name">{d.persona.nombre}</span>
            {d.persona.roles.map((r) => (
              <Pill key={r.label} tone={r.tone}>
                {r.label}
              </Pill>
            ))}
          </div>
          <div className="kapiuara-personhead__sub">
            DNI {d.persona.dni} · {d.email} · {d.ciudad}
          </div>
        </div>
        <div className="scr__actions scr__actions--nowrap">
          <KapiuaraButton onClick={() => kapiuaraToast.info("Editar persona (demo)")}>Editar</KapiuaraButton>
          <KapiuaraIconButton
            aria-label="Más acciones"
            onClick={() => kapiuaraToast.info("Más acciones (demo)")}
          />
        </div>
      </div>

      <div className="scr__tabs-wrap">
        <div className="kapiuara-tabs" role="tablist" aria-label="Secciones">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`kapiuara-tab${tab === t ? " kapiuara-tab--on" : ""}`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className={`kapiuara-detail-body${panelCollapsed ? " kapiuara-detail-body--collapsed" : ""}`}>
        <CarreraPanel
          d={d}
          collapsed={panelCollapsed}
          onToggle={() => setPanelCollapsed((c) => !c)}
          onInscribirMateria={() => setModal("materia")}
          onInscribirMesa={() => setModal("mesa")}
        />
        <div className="kapiuara-detail-content">
          {tab === "Resumen" && <Resumen d={d} onHistorial={() => setTab("Historial")} />}
          {tab === "Inscripciones" && <Inscripciones d={d} onBaja={setBaja} />}
          {tab === "Historial" && <Historial d={d} />}
          {tab === "Plan de estudio" && <PlanEstudio d={d} />}
          {tab === "Aranceles" && <Aranceles d={d} />}
          {tab === "Documentación" && <Documentacion d={d} />}
        </div>
      </div>

      {modal && (
        <InscribirModal
          tipo={modal}
          subtitle={`${d.persona.nombre} · ${carrera} (${d.plan}) · período 2026 · 2º cuatrimestre`}
          onClose={() => setModal(null)}
        />
      )}

      <KapiuaraConfirm
        open={baja !== null}
        variant="danger"
        title="¿Dar de baja?"
        message={`Se dará de baja a ${baja ?? ""}. Esta acción no se puede deshacer.`}
        confirmLabel="Dar de baja"
        onClose={() => setBaja(null)}
        onConfirm={() => {
          kapiuaraToast.success(`${baja ?? "La materia"} dada de baja`);
          setBaja(null);
        }}
      />
    </div>
  );
};

/** Pantalla Persona · detalle. El panel de contexto del shell (`ScreenPanels`) es la navegación de Personas. */
export const PersonaDetailView = ({ d, ctx }: { d: PersonaDetalle; ctx: ScreenCtx }) => (
  <Content key={d.persona.id} d={d} ctx={ctx} />
);
