import { BookOpen, ClipboardList, GraduationCap, Monitor, Users } from "lucide-react";
import {
  KapiAccessCard,
  KapiAccordion,
  KapiAvatar,
  KapiBadge,
  KapiBreadcrumb,
  KapiCard,
  KapiCluster,
  KapiDivider,
  KapiGrid,
  KapiPageHeader,
  KapiProgress,
  KapiStat,
  KapiTag,
  kapiToast,
  type KapiAccordionItem,
  type KapiBadgeVariant
} from "@kapiuara/ui";
import {
  CURSOS,
  DESIGNACIONES,
  RESPONSABLE,
  EVALUACIONES,
  comisionesCompletas,
  designacionesPorVencer,
  totalInscriptos,
  type Curso,
  type ComisionEstado,
  type Designacion
} from "../mock/responsable";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import "./screens.css";

const COMISION: Record<ComisionEstado, { variant: KapiBadgeVariant; label: string }> = {
  abierta: { variant: "success", label: "Abierta" },
  completa: { variant: "warning", label: "Sin cupo" },
  cerrada: { variant: "neutral", label: "Cerrada" }
};

const DESIGNACION: Record<Designacion["estado"], KapiBadgeVariant> = {
  vigente: "success",
  "por vencer": "warning",
  vencida: "danger"
};

/** `2026-12-03` → `3 de diciembre`. Sin `Date.now()`: la captura tiene que ser estable. */
const fechaLarga = (iso: string): string =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "long" });

const periodo = (d: Designacion): string =>
  `${d.desde.slice(0, 4)} – ${d.hasta.slice(0, 4)} · ${d.resolucion}`;

/** Un curso como panel del acordeón: sus secciones con cupo y estado. */
const catedraItem = (curso: Curso): KapiAccordionItem => ({
  id: curso.id,
  title: (
    <KapiCluster align="center">
      <strong>{curso.materia}</strong>
      <KapiTag size="sm">{curso.codigo}</KapiTag>
      <span className="kapi-muted">{curso.especialidad}</span>
    </KapiCluster>
  ),
  content: (
    <div className="kapi-stack">
      {curso.secciones.map((seccion) => (
        <div key={seccion.id} className="demo-responsable__comision">
          <div>
            <KapiCluster align="center">
              <strong>{seccion.nombre}</strong>
              <KapiBadge variant={COMISION[seccion.estado].variant} size="sm">
                {COMISION[seccion.estado].label}
              </KapiBadge>
            </KapiCluster>
            <p className="kapi-muted demo-doc">
              {seccion.turno} · {seccion.dia} · {seccion.sala}
            </p>
          </div>
          <KapiProgress
            value={Math.round((seccion.inscriptos / seccion.cupo) * 100)}
            tone={seccion.inscriptos >= seccion.cupo ? "warning" : "primary"}
            label={`${seccion.inscriptos} de ${seccion.cupo} inscriptos`}
            showValue
          />
        </div>
      ))}
    </div>
  )
});

/** Panel responsable: lo que ve un responsable al entrar, con sus accesos, cursos y evaluaciones. */
export const ResponsableView = ({ ctx }: { ctx: ScreenCtx }) => {
  const porVencer = designacionesPorVencer();

  return (
    <div className="kapi-stack">
      <KapiBreadcrumb
        items={[{ label: "Inicio", onClick: () => ctx.go(SCREEN_GROUP, "portal") }, { label: "Responsable" }]}
      />

      <KapiPageHeader
        title={`Hola, ${RESPONSABLE.nombre.split(" ")[0]}`}
        subtitle={`${RESPONSABLE.cargo} · Expediente ${RESPONSABLE.expediente} · ${RESPONSABLE.división}`}
        chip={<KapiAvatar name={RESPONSABLE.nombre} initials={RESPONSABLE.iniciales} size="md" />}
      />

      {porVencer.length > 0 && (
        <KapiCard className="demo-responsable__aviso">
          <KapiCluster align="center" justify="between" wrap>
            <span>
              Tenés <strong>{porVencer.length}</strong> designación por vencer:{" "}
              {porVencer.map((d) => d.materia).join(", ")}.
            </span>
            <KapiBadge variant="warning">Renovar antes de fin de año</KapiBadge>
          </KapiCluster>
        </KapiCard>
      )}

      <KapiGrid min={220}>
        <KapiStat
          label="Cursos"
          value={CURSOS.length}
          note="Este período y el anterior"
          icon={<BookOpen size={18} />}
          iconTone="primary"
        />
        <KapiStat
          label="Participantes"
          value={totalInscriptos()}
          note="Sumando todas las secciones"
          icon={<Users size={18} />}
          iconTone="info"
        />
        <KapiStat
          label="Secciones sin cupo"
          value={comisionesCompletas()}
          note="Llegaron al límite"
          icon={<ClipboardList size={18} />}
          iconTone="warning"
        />
        <KapiStat
          label="Evaluaciones próximas"
          value={EVALUACIONES.length}
          note="Diciembre"
          icon={<GraduationCap size={18} />}
          iconTone="success"
        />
      </KapiGrid>

      <section className="kapi-stack">
        <h2 className="kapi-subtitle">Accesos</h2>
        <KapiGrid min={260}>
          <KapiAccessCard
            icon={<BookOpen size={22} />}
            tone="primary"
            title="Mis cursos"
            description="Secciones, listas de participantes y actividades"
            onClick={() => ctx.go(SCREEN_GROUP, "responsable")}
          />
          <KapiAccessCard
            icon={<ClipboardList size={22} />}
            tone="info"
            title="Mis designaciones"
            description="Cargos, dedicación y vencimientos"
            onClick={() => kapiToast.info("En el demo, las designaciones están más abajo")}
          />
          <KapiAccessCard
            icon={<Monitor size={22} />}
            tone="success"
            title="Portal interno"
            description="Entrá a la sala con tu sesión"
            href="https://example.edu/campus"
            newTab
            external
          />
        </KapiGrid>
      </section>

      <section className="kapi-stack">
        <h2 className="kapi-subtitle">Mis cursos</h2>
        <KapiAccordion items={CURSOS.map(catedraItem)} defaultOpenIds={[CURSOS[0]?.id ?? ""]} />
      </section>

      <KapiGrid min={320}>
        <KapiCard>
          <h2 className="kapi-subtitle">Próximas evaluaciones</h2>
          <div className="kapi-stack">
            {EVALUACIONES.map((evaluación) => (
              <div key={evaluación.id}>
                <KapiCluster align="center" justify="between" wrap>
                  <div>
                    <strong>{evaluación.materia}</strong>
                    <p className="kapi-muted demo-doc">
                      {fechaLarga(evaluación.fecha)} · llamado {evaluación.llamado} · {evaluación.sala}
                    </p>
                  </div>
                  <KapiCluster align="center">
                    <KapiTag size="sm">{evaluación.rol}</KapiTag>
                    <KapiBadge variant="info" size="sm">
                      {evaluación.inscriptos} inscriptos
                    </KapiBadge>
                  </KapiCluster>
                </KapiCluster>
                <KapiDivider />
              </div>
            ))}
          </div>
        </KapiCard>

        <KapiCard>
          <h2 className="kapi-subtitle">Mis designaciones</h2>
          <div className="kapi-stack">
            {DESIGNACIONES.map((d) => (
              <div key={d.id}>
                <KapiCluster align="center" justify="between" wrap>
                  <div>
                    <strong>{d.cargo}</strong>
                    <p className="kapi-muted demo-doc">
                      {d.materia} · {d.dedicacion} · {periodo(d)}
                    </p>
                  </div>
                  <KapiBadge variant={DESIGNACION[d.estado]} size="sm">
                    {d.estado}
                  </KapiBadge>
                </KapiCluster>
                <KapiDivider />
              </div>
            ))}
          </div>
        </KapiCard>
      </KapiGrid>
    </div>
  );
};
