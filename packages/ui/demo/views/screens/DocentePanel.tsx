import {
  KapiBadge,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { CATEDRAS, DESIGNACIONES, MESAS, designacionesPorVencer } from "../mock/docente";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

/** Panel contextual del docente: sus cátedras y lo que tiene pendiente. */
export const DocentePanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const porVencer = designacionesPorVencer().length;

  return (
    <KapiContextSlot title="Docente">
      <KapiPanelLabel>Mis cátedras</KapiPanelLabel>
      <KapiPanelList>
        {CATEDRAS.map((c) => (
          <KapiPanelItem
            key={c.id}
            trailing={
              <KapiBadge size="sm" variant="neutral">
                {c.comisiones.length}
              </KapiBadge>
            }
          >
            {c.materia}
          </KapiPanelItem>
        ))}
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiPanelLabel>Pendientes</KapiPanelLabel>
      <KapiPanelList>
        <KapiPanelItem
          trailing={
            porVencer > 0 ? (
              <KapiBadge size="sm" variant="warning">
                {porVencer}
              </KapiBadge>
            ) : undefined
          }
        >
          Designaciones por vencer
        </KapiPanelItem>
        <KapiPanelItem
          trailing={
            <KapiBadge size="sm" variant="info">
              {MESAS.length}
            </KapiBadge>
          }
        >
          Mesas de examen
        </KapiPanelItem>
        <KapiPanelItem
          trailing={
            <KapiBadge size="sm" variant="neutral">
              {DESIGNACIONES.length}
            </KapiBadge>
          }
        >
          Historial de designaciones
        </KapiPanelItem>
      </KapiPanelList>
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </KapiContextSlot>
  );
};
