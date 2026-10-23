import { ArrowLeft, FilePlus2, Folder, Inbox, ListChecks } from "lucide-react";
import {
  KapiuaraBadge,
  KapiuaraContextSections,
  KapiuaraContextSlot,
  KapiuaraPanelDivider,
  KapiuaraPanelHint,
  KapiuaraPanelItem,
  KapiuaraPanelLabel,
  KapiuaraPanelList,
  KapiuaraSwitch,
  KapiuaraTag,
  type KapiuaraContextPanelSection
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
    <KapiuaraBadge variant={def.tone} size="sm">
      {def.label}
    </KapiuaraBadge>
  );
};

export const DemoradoTag = ({ t }: { t: Tramite }) =>
  isDemorado(t) ? (
    <KapiuaraTag tone="danger" size="sm">
      Demorado
    </KapiuaraTag>
  ) : null;

type PanelProps = { ctx: ScreenCtx; active: "inicio" | "listado" | "detalle"; currentId?: string };

/** Panel de contexto común de las tres pantallas de Trámites. */
export const TramitesPanel = ({ ctx, active, currentId }: PanelProps) => {
  const { tramites, simulateError, carpetas } = useTramitesStore();
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);
  // Mismos números que el rail y "Mi trabajo": salen de una sola fuente (avisos.ts).
  const { pendientes, demorados } = useTramitesAvisos();

  const recientes: KapiuaraContextPanelSection = {
    id: "recientes",
    label: "Recientes",
    items: tramites.slice(0, 4).map((t) => ({ id: t.id, label: t.numero, detail: t.asunto }))
  };

  return (
    // Plegado queda como tira de íconos con tooltip y avisos (en vez de desaparecer).
    <KapiuaraContextSlot title="Trámites" collapsedMode="mini">
      <KapiuaraPanelList>
        {active === "detalle" && (
          <KapiuaraPanelItem
            onClick={() => go(TRAMITES_SECTIONS.listado)}
            trailing={<ArrowLeft size={14} strokeWidth={2} />}
          >
            Volver al listado
          </KapiuaraPanelItem>
        )}
        <KapiuaraPanelItem
          active={active === "inicio"}
          onClick={() => go(TRAMITES_SECTIONS.inicio)}
          icon={<Inbox size={15} strokeWidth={2} />}
          badge={pendientes}
          badgeLabel={`${pendientes} esperando tu acción`}
        >
          Mi trabajo
        </KapiuaraPanelItem>
        <KapiuaraPanelItem
          active={active === "listado"}
          onClick={() => go(TRAMITES_SECTIONS.listado)}
          icon={<ListChecks size={15} strokeWidth={2} />}
          badge={demorados}
          badgeTone="danger"
          badgeLabel={`${demorados} demorados`}
        >
          Todos los trámites
        </KapiuaraPanelItem>
        <KapiuaraPanelItem
          onClick={() => go(TRAMITES_SECTIONS.listado, NUEVO_PARAM)}
          icon={<FilePlus2 size={15} strokeWidth={2} />}
        >
          Nuevo trámite
        </KapiuaraPanelItem>
      </KapiuaraPanelList>
      <KapiuaraPanelDivider />
      <KapiuaraPanelLabel>Carpetas</KapiuaraPanelLabel>
      <KapiuaraPanelList>
        {Object.entries(carpetas).map(([nombre, ids]) => (
          <KapiuaraPanelItem
            key={nombre}
            icon={<Folder size={15} strokeWidth={2} />}
            trailing={
              <KapiuaraBadge variant="neutral" size="sm">
                {ids.length}
              </KapiuaraBadge>
            }
          >
            {nombre}
          </KapiuaraPanelItem>
        ))}
      </KapiuaraPanelList>
      <KapiuaraPanelDivider />
      <KapiuaraContextSections
        sections={[recientes]}
        {...(currentId ? { activeId: currentId } : {})}
        onSelect={(id) => go(TRAMITES_SECTIONS.detalle, id)}
      />
      {active === "listado" && (
        <label className="trm-panel__switch">
          <KapiuaraSwitch checked={simulateError} onChange={(e) => setSimulateError(e.target.checked)} />
          Simular error de carga
        </label>
      )}
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
      <KapiuaraPanelHint>
        Datos en memoria: los cambios de estado, pases y comentarios duran hasta recargar la página.
      </KapiuaraPanelHint>
    </KapiuaraContextSlot>
  );
};
