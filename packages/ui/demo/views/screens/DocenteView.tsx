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
  CATEDRAS,
  DESIGNACIONES,
  DOCENTE,
  MESAS,
  comisionesCompletas,
  designacionesPorVencer,
  totalInscriptos,
  type Catedra,
  type ComisionEstado,
  type Designacion
} from "../mock/docente";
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

/** Una cátedra como panel del acordeón: sus comisiones con cupo y estado. */
const catedraItem = (catedra: Catedra): KapiAccordionItem => ({
  id: catedra.id,
  title: (
    <KapiCluster gap="3" align="center">
      <strong>{catedra.materia}</strong>
      <KapiTag size="sm">{catedra.codigo}</KapiTag>
      <span className="kapi-muted">{catedra.carrera}</span>
    </KapiCluster>
  ),
  content: (
    <div className="kapi-stack">
      {catedra.comisiones.map((comision) => (
        <div key={comision.id} className="demo-docente__comision">
          <div>
            <KapiCluster gap="2" align="center">
              <strong>{comision.nombre}</strong>
              <KapiBadge variant={COMISION[comision.estado].variant} size="sm">
                {COMISION[comision.estado].label}
              </KapiBadge>
            </KapiCluster>
            <p className="kapi-muted demo-doc">
              {comision.turno} · {comision.dia} · {comision.aula}
            </p>
          </div>
          <KapiProgress
            value={Math.round((comision.inscriptos / comision.cupo) * 100)}
            tone={comision.inscriptos >= comision.cupo ? "warning" : "primary"}
            label={`${comision.inscriptos} de ${comision.cupo} inscriptos`}
            showValue
          />
        </div>
      ))}
    </div>
  )
});

/** Panel docente: lo que ve un profesor al entrar, con sus accesos, cátedras y mesas. */
export const DocenteView = ({ ctx }: { ctx: ScreenCtx }) => {
  const porVencer = designacionesPorVencer();

  return (
    <div className="kapi-stack">
      <KapiBreadcrumb
        items={[{ label: "Inicio", onClick: () => ctx.go(SCREEN_GROUP, "portal") }, { label: "Docente" }]}
      />

      <KapiPageHeader
        title={`Hola, ${DOCENTE.nombre.split(" ")[0]}`}
        subtitle={`${DOCENTE.cargo} · Legajo ${DOCENTE.legajo} · ${DOCENTE.facultad}`}
        chip={<KapiAvatar name={DOCENTE.nombre} initials={DOCENTE.iniciales} size="md" />}
      />

      {porVencer.length > 0 && (
        <KapiCard className="demo-docente__aviso">
          <KapiCluster gap="3" align="center" justify="between" wrap>
            <span>
              Tenés <strong>{porVencer.length}</strong> designación por vencer:{" "}
              {porVencer.map((d) => d.materia).join(", ")}.
            </span>
            <KapiBadge variant="warning">Renovar antes de fin de año</KapiBadge>
          </KapiCluster>
        </KapiCard>
      )}

      <KapiGrid min={220} gap="4">
        <KapiStat
          label="Cátedras"
          value={CATEDRAS.length}
          note="Este semestre y el anterior"
          icon={<BookOpen size={18} />}
          iconTone="primary"
        />
        <KapiStat
          label="Alumnos"
          value={totalInscriptos()}
          note="Sumando todas las comisiones"
          icon={<Users size={18} />}
          iconTone="info"
        />
        <KapiStat
          label="Comisiones sin cupo"
          value={comisionesCompletas()}
          note="Llegaron al límite"
          icon={<ClipboardList size={18} />}
          iconTone="warning"
        />
        <KapiStat
          label="Mesas próximas"
          value={MESAS.length}
          note="Diciembre"
          icon={<GraduationCap size={18} />}
          iconTone="success"
        />
      </KapiGrid>

      <section className="kapi-stack">
        <h2 className="kapi-subtitle">Accesos</h2>
        <KapiGrid min={260} gap="4">
          <KapiAccessCard
            icon={<BookOpen size={22} />}
            tone="primary"
            title="Mis cátedras"
            description="Comisiones, listas de alumnos y actividades"
            onClick={() => ctx.go(SCREEN_GROUP, "docente")}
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
            title="Campus virtual"
            description="Entrá al aula con tu sesión"
            href="https://example.edu/campus"
            newTab
            external
          />
        </KapiGrid>
      </section>

      <section className="kapi-stack">
        <h2 className="kapi-subtitle">Mis cátedras</h2>
        <KapiAccordion items={CATEDRAS.map(catedraItem)} defaultOpenIds={[CATEDRAS[0]?.id ?? ""]} />
      </section>

      <KapiGrid min={320} gap="4">
        <KapiCard>
          <h2 className="kapi-subtitle">Próximas mesas</h2>
          <div className="kapi-stack">
            {MESAS.map((mesa) => (
              <div key={mesa.id}>
                <KapiCluster gap="3" align="center" justify="between" wrap>
                  <div>
                    <strong>{mesa.materia}</strong>
                    <p className="kapi-muted demo-doc">
                      {fechaLarga(mesa.fecha)} · llamado {mesa.llamado} · {mesa.aula}
                    </p>
                  </div>
                  <KapiCluster gap="2" align="center">
                    <KapiTag size="sm">{mesa.rol}</KapiTag>
                    <KapiBadge variant="info" size="sm">
                      {mesa.inscriptos} inscriptos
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
                <KapiCluster gap="3" align="center" justify="between" wrap>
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
