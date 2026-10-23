import { useMemo, useRef, useState } from "react";
import { AlarmClock, CheckCircle2, Hourglass, Inbox, Plus, Search } from "lucide-react";
import {
  KapiuaraButton,
  KapiuaraEmpty,
  KapiuaraInput,
  KapiuaraNotificationBell,
  KapiuaraSegmented,
  KapiuaraStat,
  KapiuaraTable,
  KapiuaraTag,
  formatRelativeTime,
  useHotkey,
  type KapiuaraSegmentedItem,
  type KapiuaraTableColumn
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

  const items: KapiuaraSegmentedItem<TramitesBandeja>[] = [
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

  const columns: KapiuaraTableColumn<Tramite>[] = [
    {
      key: "numero",
      label: "Trámite",
      width: 250,
      sticky: true,
      render: (t) => (
        <div className="trm-cell">
          <span className="trm-num">{t.numero}</span>
          <span className="kapiuara-strong trm-ellipsis">{t.asunto}</span>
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
          <span className="kapiuara-strong">{estadoDef(t.tipo, t.estado).accion ?? "Seguir el trámite"}</span>
          <span className="trm-tags">
            {t.misRoles.length ? (
              t.misRoles.map((r) => (
                <KapiuaraTag key={r} size="sm" tone="primary">
                  {ROL_LABEL[r]}
                </KapiuaraTag>
              ))
            ) : (
              <span className="kapiuara-muted">{t.area}</span>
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
          <span className={isDemorado(t) ? "trm-late" : "kapiuara-strong"}>{plazoTexto(t)}</span>
          <span className="kapiuara-muted">Actualizado {formatRelativeTime(t.actualizado, now)}</span>
        </div>
      )
    },
    {
      key: "ir",
      label: "",
      width: 110,
      align: "right",
      render: (t) => (
        <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => ver(t)}>
          Abrir
        </KapiuaraButton>
      )
    }
  ];

  return (
    <div className="scr trm">
      <div className="scr__head">
        <div>
          <div className="kapiuara-breadcrumb">
            Trámites · <b>Mi trabajo</b>
          </div>
          <h1 className="kapiuara-title">Hola, Nicolás</h1>
          <p className="kapiuara-muted trm-sub">
            Tienes {grupos.toca.length} trámites esperando tu acción y {grupos.demorados.length} demorados en
            la facultad.
          </p>
        </div>
        <div className="scr__actions">
          <KapiuaraInput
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
          <KapiuaraNotificationBell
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
          <KapiuaraButton
            variant="primary"
            icon={<Plus size={15} strokeWidth={2.2} />}
            onClick={() => go(TRAMITES_SECTIONS.listado, NUEVO_PARAM)}
          >
            Nuevo trámite
          </KapiuaraButton>
        </div>
      </div>

      <div className="trm-stats">
        <KapiuaraStat
          label="Te toca a ti"
          value={grupos.toca.length}
          note="Con un rol tuyo asignado"
          tone="primary"
          icon={<Inbox size={18} />}
        />
        <KapiuaraStat
          label="En curso"
          value={grupos.curso.length}
          note="Abiertos en otras áreas"
          tone="info"
          icon={<Hourglass size={18} />}
        />
        <KapiuaraStat
          label="Demorados"
          value={grupos.demorados.length}
          note="Superaron el plazo del estado"
          tone="danger"
          icon={<AlarmClock size={18} />}
        />
        <KapiuaraStat
          label="Resueltos este mes"
          value={resueltosMes}
          note={`De ${Object.keys(TIPOS).length} tipos de trámite`}
          tone="success"
          icon={<CheckCircle2 size={18} />}
        />
      </div>

      <div className="trm-scroll-x">
        <KapiuaraSegmented<TramitesBandeja>
          items={items}
          value={bandeja}
          onChange={setBandeja}
          aria-label="TramitesBandeja"
        />
      </div>

      <div className="kapiuara-card scr__tablecard">
        {rows.length ? (
          <KapiuaraTable<Tramite> columns={columns} rows={rows} maxHeight="none" mobileCards />
        ) : (
          <KapiuaraEmpty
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
