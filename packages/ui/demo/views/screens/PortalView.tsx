import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import {
  KapiuaraBadge,
  KapiuaraButton,
  KapiuaraCountdown,
  KapiuaraInput,
  KapiuaraPageHeader,
  KapiuaraTable,
  KapiuaraTabs,
  kapiuaraToast,
  type KapiuaraBadgeVariant,
  type KapiuaraTableColumn
} from "@kapiuara/ui";
import {
  PORTAL_TRAMITES,
  PORTAL_USUARIO,
  bucketCount,
  plazoDate,
  type PortalBucket,
  type PortalTramite
} from "../mock/portal";
import type { ScreenCtx } from "./screenCtx";
import "./portal.css";

const VARIANT: Record<string, KapiuaraBadgeVariant> = {
  success: "success",
  info: "info",
  warning: "warning",
  danger: "danger",
  primary: "primary",
  muted: "neutral"
};

const TABS: ReadonlyArray<{ id: PortalBucket; label: string }> = [
  { id: "toca", label: "Te toca a vos" },
  { id: "curso", label: "En curso" },
  { id: "demorados", label: "Demorados" }
];

/** Pantalla "Mi trabajo" del portal para el usuario normal (no admin). */
export const PortalView = ({ ctx }: { ctx: ScreenCtx }) => {
  const [tab, setTab] = useState<PortalBucket>("toca");
  const [q, setQ] = useState("");

  const filas = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PORTAL_TRAMITES.filter(
      (t) => t.bucket === tab && (!s || `${t.numero} ${t.tramite} ${t.estado}`.toLowerCase().includes(s))
    );
  }, [tab, q]);

  const columns = useMemo<KapiuaraTableColumn<PortalTramite>[]>(
    () => [
      {
        key: "numero",
        label: "Número",
        width: 190,
        sortable: true,
        copyable: true,
        render: (t) => <span className="portal__num">{t.numero}</span>
      },
      {
        key: "tramite",
        label: "Trámite",
        width: 220,
        sortable: true,
        render: (t) => <b className="kapiuara-strong">{t.tramite}</b>
      },
      {
        key: "queHacer",
        label: "Qué tenés que hacer",
        flex: true,
        width: 260,
        render: (t) => (
          <span className="portal__todo">
            <ArrowRight size={14} strokeWidth={2.2} />
            {t.queHacer}
          </span>
        )
      },
      {
        key: "estado",
        label: "Estado",
        width: 190,
        sortable: true,
        render: (t) => (
          <KapiuaraBadge variant={VARIANT[t.estadoTone] ?? "neutral"} size="sm" dot>
            {t.estado}
          </KapiuaraBadge>
        )
      },
      {
        key: "plazo",
        label: "Plazo",
        width: 150,
        render: (t) => {
          const d = plazoDate(t);
          return d ? <KapiuaraCountdown to={d} size="sm" /> : <span className="kapiuara-muted">—</span>;
        }
      },
      {
        key: "abrir",
        label: "",
        width: 90,
        align: "right",
        render: (t) => (
          <KapiuaraButton
            size="sm"
            variant="tonal-primary"
            onClick={() => kapiuaraToast.info(`Abrir ${t.numero} (demo)`)}
          >
            Abrir
          </KapiuaraButton>
        )
      }
    ],
    []
  );

  const toca = bucketCount("toca");

  return (
    <div className="portal">
      <KapiuaraPageHeader
        title="Buen día, Lucía"
        subtitle={`Tenés ${toca} trámites que esperan una acción tuya`}
        actions={<div className="portal__rail">{ctx.railToggle}</div>}
        collapseOnScroll={false}
        sticky={false}
      />

      <div className="portal__bar">
        <KapiuaraTabs
          aria-label="Mis trámites"
          value={tab}
          onChange={setTab}
          tabs={TABS.map((t) => ({
            id: t.id,
            label: (
              <>
                {t.label}
                <span className="portal__tabn">{bucketCount(t.id)}</span>
              </>
            )
          }))}
        />
        <div className="portal__search">
          <KapiuaraInput
            type="search"
            size="sm"
            placeholder="Buscar por número, trámite o estado…"
            aria-label={`Buscar en trámites de ${PORTAL_USUARIO.nombre}`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="kapiuara-card">
        {filas.length ? (
          <KapiuaraTable<PortalTramite>
            columns={columns}
            rows={filas}
            maxHeight="none"
            onCopy={() => kapiuaraToast.info("Número copiado")}
          />
        ) : (
          <div className="portal__empty">
            <Search size={28} strokeWidth={1.6} />
            <b>Sin trámites</b>
            <span>No hay resultados para esta búsqueda.</span>
          </div>
        )}
      </div>
    </div>
  );
};
