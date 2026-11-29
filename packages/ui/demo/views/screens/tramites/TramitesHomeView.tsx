import { useMemo, useRef, useState } from "react";
import { AlarmClock, CheckCircle2, Hourglass, Inbox, Plus, Search } from "lucide-react";
import {
  KapiBreadcrumb,
  KapiButton,
  KapiCluster,
  KapiEmpty,
  KapiGrid,
  KapiInput,
  KapiNotificationBell,
  KapiSegmented,
  KapiStack,
  KapiStat,
  KapiTable,
  KapiTag,
  formatRelativeTime,
  useHotkey,
  type KapiSegmentedItem,
  type KapiTableColumn
} from "@kapiuara/ui";
import {
  ROL_LABEL,
  TIPOS,
  TRAMITES_NOW,
  estadoDef,
  isDemorado,
  isFinal,
  type Tramite
} from "../../mock/tramites";
import { bandejasDe, type TramitesBandeja } from "./avisos";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import { DemoradoTag, EstadoBadge } from "./parts";
import { NUEVO_PARAM, TRAMITES_SECTIONS, plazoTexto } from "./routes";
import { markAllNotificaciones, markNotificacion, useTramitesStore } from "./store";

/** Pantalla "Mi trabajo": lo que te toca hacer hoy. */
export const TramitesHomeView = ({ ctx }: { ctx: ScreenCtx }) => {
  const { tramites, notificaciones, now } = useTramitesStore();
  const [bandeja, setBandeja] = useState<TramitesBandeja>("toca");
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  const ver = (t: Tramite) => go(TRAMITES_SECTIONS.detalle, t.id);

  useHotkey("/", () => searchRef.current?.focus());

  const grupos = useMemo(() => bandejasDe(tramites), [tramites]);

  const resueltosMes = tramites.filter(
    (t) => isFinal(t) && t.estadoDesde.getMonth() === TRAMITES_NOW.getMonth()
  ).length;

  const items: KapiSegmentedItem<TramitesBandeja>[] = [
    { id: "toca", label: "Te toca a ti", count: grupos.toca.length },
    { id: "curso", label: "En curso", count: grupos.curso.length },
    { id: "demorados", label: "Demorados", count: grupos.demorados.length, activeTone: "danger" }
  ];

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return grupos[bandeja].filter(
      (t) => !needle || `${t.numero} ${t.asunto} ${t.solicitante}`.toLowerCase().includes(needle)
    );
  }, [grupos, bandeja, q]);

  const columns: KapiTableColumn<Tramite>[] = [
    {
      key: "numero",
      label: "Trámite",
      width: 250,
      sticky: true,
      render: (t) => (
        <div className="trm-cell">
          <span className="trm-num">{t.numero}</span>
          <span className="kapi-strong trm-ellipsis">{t.asunto}</span>
        </div>
      )
    },
    {
      key: "accion",
      label: "Qué tienes que hacer",
      flex: true,
      width: 220,
      render: (t) => (
        <div className="trm-cell">
          <span className="kapi-strong">{estadoDef(t.tipo, t.estado).accion ?? "Seguir el trámite"}</span>
          <span className="trm-tags">
            {t.misRoles.length ? (
              t.misRoles.map((r) => (
                <KapiTag key={r} size="sm" tone="primary">
                  {ROL_LABEL[r]}
                </KapiTag>
              ))
            ) : (
              <span className="kapi-muted">{t.area}</span>
            )}
          </span>
        </div>
      )
    },
    {
      key: "estado",
      label: "Estado",
      width: 170,
      render: (t) => (
        <span className="trm-tags">
          <EstadoBadge t={t} />
          <DemoradoTag t={t} />
        </span>
      )
    },
    {
      key: "plazo",
      label: "Plazo",
      width: 150,
      render: (t) => (
        <div className="trm-cell">
          <span className={isDemorado(t) ? "trm-late" : "kapi-strong"}>{plazoTexto(t)}</span>
          <span className="kapi-muted">Actualizado {formatRelativeTime(t.actualizado, now)}</span>
        </div>
      )
    },
    {
      key: "ir",
      label: <span className="kapi-sr-only">Ir</span>,
      width: 110,
      align: "end",
      render: (t) => (
        <KapiButton size="sm" tone="primary" variant="tonal" onClick={() => ver(t)}>
          Abrir
        </KapiButton>
      )
    }
  ];

  return (
    <KapiStack gap="var(--kapi-space-7)" fill className="trm">
      <KapiCluster justify="between" gap="var(--kapi-space-6)" className="scr__head">
        <div>
          <KapiBreadcrumb items={[{ label: "Trámites" }, { label: "Mi trabajo" }]} />
          <h1 className="kapi-title">Hola, Nicolás</h1>
          <p className="kapi-muted trm-sub">
            Tienes {grupos.toca.length} trámites esperando tu acción y {grupos.demorados.length} demorados en
            la división.
          </p>
        </div>
        <KapiCluster gap="var(--kapi-space-4)">
          <KapiInput
            ref={searchRef}
            type="search"
            className="trm-search"
            startIcon={<Search size={15} strokeWidth={1.9} />}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            clearable
            onClear={() => setQ("")}
            placeholder="Buscar número, asunto o persona"
            aria-label="Buscar en mi trabajo"
            shortcut="/"
          />
          <KapiNotificationBell
            items={notificaciones}
            now={now}
            onItemSelect={(n) => {
              markNotificacion(n.id);
              const target = notificaciones.find((x) => x.id === n.id);
              if (target) go(TRAMITES_SECTIONS.detalle, target.tramiteId);
            }}
            onMarkAllRead={markAllNotificaciones}
            onViewAll={() => go(TRAMITES_SECTIONS.listado)}
          />
          <KapiButton
            tone="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => go(TRAMITES_SECTIONS.listado, NUEVO_PARAM)}
          >
            Nuevo trámite
          </KapiButton>
        </KapiCluster>
      </KapiCluster>

      <KapiGrid min={200}>
        <KapiStat
          label="Te toca a ti"
          value={grupos.toca.length}
          note="Con un rol tuyo asignado"
          tone="primary"
          icon={<Inbox size={18} />}
        />
        <KapiStat
          label="En curso"
          value={grupos.curso.length}
          note="Abiertos en otras áreas"
          tone="info"
          icon={<Hourglass size={18} />}
        />
        <KapiStat
          label="Demorados"
          value={grupos.demorados.length}
          note="Superaron el plazo del estado"
          tone="danger"
          icon={<AlarmClock size={18} />}
        />
        <KapiStat
          label="Resueltos este mes"
          value={resueltosMes}
          note={`De ${Object.keys(TIPOS).length} tipos de trámite`}
          tone="success"
          icon={<CheckCircle2 size={18} />}
        />
      </KapiGrid>

      <div className="trm-scroll-x">
        <KapiSegmented<TramitesBandeja>
          items={items}
          value={bandeja}
          onChange={setBandeja}
          aria-label="TramitesBandeja"
        />
      </div>

      <div className="kapi-card scr__tablecard">
        {rows.length ? (
          <KapiTable<Tramite> columns={columns} rows={rows} maxHeight="none" mobileCards />
        ) : (
          <KapiEmpty
            icon={<Inbox size={28} strokeWidth={1.6} />}
            title={q ? "Ningún trámite coincide con la búsqueda" : "Nada pendiente por aquí"}
            description={
              q ? "Revisa el número o prueba con el apellido." : "Cuando te asignen uno, aparece aquí."
            }
          />
        )}
      </div>
    </KapiStack>
  );
};
