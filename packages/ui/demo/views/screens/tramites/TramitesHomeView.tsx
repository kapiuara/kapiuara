import { useMemo, useRef, useState } from "react";
import { AlarmClock, CheckCircle2, Hourglass, Inbox, Plus, Search } from "lucide-react";
import {
  CapyButton,
  CapyEmpty,
  CapyInput,
  CapyNotificationBell,
  CapySegmented,
  CapyStat,
  CapyTable,
  CapyTag,
  formatRelativeTime,
  useHotkey,
  type CapySegmentedItem,
  type CapyTableColumn
} from "@capy/ui";
import {
  ROL_LABEL,
  TIPOS,
  TRAMITES_NOW,
  estadoDef,
  isDemorado,
  isFinal,
  meToca,
  type Tramite
} from "../../mock/tramites";
import { SCREEN_GROUP, type ScreenCtx } from "../shared";
import { DemoradoTag, EstadoBadge } from "./parts";
import { NUEVO_PARAM, TRAMITES_SECTIONS, plazoTexto } from "./routes";
import { markAllNotificaciones, markNotificacion, useTramitesStore } from "./store";

type Bandeja = "toca" | "curso" | "demorados";

/** Pantalla "Mi trabajo": lo que te toca hacer hoy. */
export const TramitesHomeView = ({ ctx }: { ctx: ScreenCtx }) => {
  const { tramites, notificaciones, now } = useTramitesStore();
  const [bandeja, setBandeja] = useState<Bandeja>("toca");
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  const ver = (t: Tramite) => go(TRAMITES_SECTIONS.detalle, t.id);

  useHotkey("/", () => searchRef.current?.focus());

  const grupos = useMemo(() => {
    const abiertos = tramites.filter((t) => !isFinal(t));
    return {
      toca: tramites.filter(meToca),
      curso: abiertos.filter((t) => t.misRoles.length === 0),
      demorados: abiertos.filter((t) => isDemorado(t))
    } satisfies Record<Bandeja, Tramite[]>;
  }, [tramites]);

  const resueltosMes = tramites.filter(
    (t) => isFinal(t) && t.estadoDesde.getMonth() === TRAMITES_NOW.getMonth()
  ).length;

  const items: CapySegmentedItem<Bandeja>[] = [
    { id: "toca", label: "Te toca a ti", count: grupos.toca.length },
    { id: "curso", label: "En curso", count: grupos.curso.length },
    { id: "demorados", label: "Demorados", count: grupos.demorados.length, color: "danger" }
  ];

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return grupos[bandeja].filter(
      (t) => !needle || `${t.numero} ${t.asunto} ${t.solicitante}`.toLowerCase().includes(needle)
    );
  }, [grupos, bandeja, q]);

  const columns: CapyTableColumn<Tramite>[] = [
    {
      key: "numero",
      label: "Trámite",
      width: 250,
      sticky: true,
      render: (t) => (
        <div className="trm-cell">
          <span className="trm-num">{t.numero}</span>
          <span className="capy-strong trm-ellipsis">{t.asunto}</span>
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
          <span className="capy-strong">{estadoDef(t.tipo, t.estado).accion ?? "Seguir el trámite"}</span>
          <span className="trm-tags">
            {t.misRoles.length ? (
              t.misRoles.map((r) => (
                <CapyTag key={r} size="sm" tone="primary">
                  {ROL_LABEL[r]}
                </CapyTag>
              ))
            ) : (
              <span className="capy-muted">{t.area}</span>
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
          <span className={isDemorado(t) ? "trm-late" : "capy-strong"}>{plazoTexto(t)}</span>
          <span className="capy-muted">Actualizado {formatRelativeTime(t.actualizado, now)}</span>
        </div>
      )
    },
    {
      key: "ir",
      label: "",
      width: 110,
      align: "right",
      render: (t) => (
        <CapyButton size="sm" variant="tonal-primary" onClick={() => ver(t)}>
          Abrir
        </CapyButton>
      )
    }
  ];

  return (
    <div className="scr trm">
      <div className="scr__head">
        <div>
          <div className="capy-breadcrumb">
            Trámites · <b>Mi trabajo</b>
          </div>
          <h1 className="capy-title">Hola, Nicolás</h1>
          <p className="capy-muted trm-sub">
            Tienes {grupos.toca.length} trámites esperando tu acción y {grupos.demorados.length} demorados en
            la facultad.
          </p>
        </div>
        <div className="scr__actions">
          <CapyInput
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
          <CapyNotificationBell
            items={notificaciones}
            now={TRAMITES_NOW}
            onItemSelect={(n) => {
              markNotificacion(n.id);
              const target = notificaciones.find((x) => x.id === n.id);
              if (target) go(TRAMITES_SECTIONS.detalle, target.tramiteId);
            }}
            onMarkAllRead={markAllNotificaciones}
            onViewAll={() => go(TRAMITES_SECTIONS.listado)}
          />
          <CapyButton
            variant="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => go(TRAMITES_SECTIONS.listado, NUEVO_PARAM)}
          >
            Nuevo trámite
          </CapyButton>
        </div>
      </div>

      <div className="trm-stats">
        <CapyStat
          label="Te toca a ti"
          value={grupos.toca.length}
          note="Con un rol tuyo asignado"
          tone="primary"
          icon={<Inbox size={18} />}
        />
        <CapyStat
          label="En curso"
          value={grupos.curso.length}
          note="Abiertos en otras áreas"
          tone="info"
          icon={<Hourglass size={18} />}
        />
        <CapyStat
          label="Demorados"
          value={grupos.demorados.length}
          note="Superaron el plazo del estado"
          tone="danger"
          icon={<AlarmClock size={18} />}
        />
        <CapyStat
          label="Resueltos este mes"
          value={resueltosMes}
          note={`De ${Object.keys(TIPOS).length} tipos de trámite`}
          tone="success"
          icon={<CheckCircle2 size={18} />}
        />
      </div>

      <div className="trm-scroll-x">
        <CapySegmented<Bandeja> items={items} value={bandeja} onChange={setBandeja} aria-label="Bandeja" />
      </div>

      <div className="capy-card scr__tablecard">
        {rows.length ? (
          <CapyTable<Tramite> columns={columns} rows={rows} maxHeight="none" mobileCards />
        ) : (
          <CapyEmpty
            icon={<Inbox size={28} strokeWidth={1.6} />}
            title={q ? "Ningún trámite coincide con la búsqueda" : "Nada pendiente por aquí"}
            description={
              q ? "Revisa el número o prueba con el apellido." : "Cuando te asignen uno, aparece aquí."
            }
          />
        )}
      </div>
    </div>
  );
};
