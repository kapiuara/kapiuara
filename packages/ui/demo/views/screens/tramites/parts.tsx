import { ArrowLeft, FilePlus2, Folder, Inbox, ListChecks } from "lucide-react";
import {
  KapiBadge,
  KapiContextSections,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList,
  KapiSwitch,
  KapiTag,
  type KapiContextPanelSection
} from "@kapiuara/ui";
import { estadoDef, isDemorado, type Tramite } from "../../mock/tramites";
import { useTramitesAvisos } from "./avisos";
import { NUEVO_PARAM, TRAMITES_SECTIONS } from "./routes";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";
import { setSimulateError, useTramitesStore } from "./store";
import "./tramites.css";

export const EstadoBadge = ({ t }: { t: Pick<Tramite, "tipo" | "estado"> }) => {
  const def = estadoDef(t.tipo, t.estado);
  return (
    <KapiBadge variant={def.tone} size="sm">
      {def.label}
    </KapiBadge>
  );
};

export const DemoradoTag = ({ t }: { t: Tramite }) =>
  isDemorado(t) ? (
    <KapiTag tone="danger" size="sm">
      Demorado
    </KapiTag>
  ) : null;

type PanelProps = { ctx: ScreenCtx; active: "inicio" | "listado" | "detalle"; currentId?: string };

/** Panel de contexto común de las tres pantallas de Trámites. */
export const TramitesPanel = ({ ctx, active, currentId }: PanelProps) => {
  const { tramites, simulateError, carpetas } = useTramitesStore();
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  // Mismos números que el rail y "Mi trabajo": salen de una sola fuente (avisos.ts).
  const { pendientes, demorados } = useTramitesAvisos();

  const recientes: KapiContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: tramites.slice(0, 4).map((t) => ({ id: t.id, label: t.numero, detail: t.asunto }))
  };

  return (
    // Plegado queda como tira de íconos con tooltip y avisos (en vez de desaparecer).
    <KapiContextSlot title="Trámites" collapsedMode="mini">
      <KapiPanelList>
        {active === "detalle" && (
          <KapiPanelItem
            onClick={() => go(TRAMITES_SECTIONS.listado)}
            trailing={<ArrowLeft size={14} strokeWidth={2} />}
          >
            Volver al listado
          </KapiPanelItem>
        )}
        <KapiPanelItem
          active={active === "inicio"}
          onClick={() => go(TRAMITES_SECTIONS.inicio)}
          icon={<Inbox size={15} strokeWidth={2} />}
          badge={pendientes}
          badgeLabel={`${pendientes} esperando tu acción`}
        >
          Mi trabajo
        </KapiPanelItem>
        <KapiPanelItem
          active={active === "listado"}
          onClick={() => go(TRAMITES_SECTIONS.listado)}
          icon={<ListChecks size={15} strokeWidth={2} />}
          badge={demorados}
          badgeTone="danger"
          badgeLabel={`${demorados} demorados`}
        >
          Todos los trámites
        </KapiPanelItem>
        <KapiPanelItem
          onClick={() => go(TRAMITES_SECTIONS.listado, NUEVO_PARAM)}
          icon={<FilePlus2 size={15} strokeWidth={2} />}
        >
          Nuevo trámite
        </KapiPanelItem>
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiPanelLabel>Carpetas</KapiPanelLabel>
      <KapiPanelList>
        {Object.entries(carpetas).map(([nombre, ids]) => (
          <KapiPanelItem
            key={nombre}
            icon={<Folder size={15} strokeWidth={2} />}
            trailing={
              <KapiBadge variant="neutral" size="sm">
                {ids.length}
              </KapiBadge>
            }
          >
            {nombre}
          </KapiPanelItem>
        ))}
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiContextSections
        sections={[recientes]}
        {...(currentId ? { activeId: currentId } : {})}
        onSelect={(id) => go(TRAMITES_SECTIONS.detalle, id)}
      />
      {active === "listado" && (
        <span className="trm-panel__switch">
          <KapiSwitch
            checked={simulateError}
            onChange={(e) => setSimulateError(e.target.checked)}
            aria-label="Simular error de carga"
          />
          Simular error de carga
        </span>
      )}
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
      <KapiPanelHint>
        Datos en memoria: los cambios de estado, pases y comentarios duran hasta recargar la página.
      </KapiPanelHint>
    </KapiContextSlot>
  );
};
