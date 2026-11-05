import {
  KapiBadge,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { CURSOS, DESIGNACIONES, EVALUACIONES, designacionesPorVencer } from "../mock/responsable";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

/** Panel contextual del responsable: sus cursos y lo que tiene pendiente. */
export const ResponsablePanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const porVencer = designacionesPorVencer().length;

  return (
    <KapiContextSlot title="Responsable">
      <KapiPanelLabel>Mis cursos</KapiPanelLabel>
      <KapiPanelList>
        {CURSOS.map((c) => (
          <KapiPanelItem
            key={c.id}
            trailing={
              <KapiBadge size="sm" tone="neutral">
                {c.secciones.length}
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
              <KapiBadge size="sm" tone="warning">
                {porVencer}
              </KapiBadge>
            ) : undefined
          }
        >
          Designaciones por vencer
        </KapiPanelItem>
        <KapiPanelItem
          trailing={
            <KapiBadge size="sm" tone="info">
              {EVALUACIONES.length}
            </KapiBadge>
          }
        >
          Evaluaciones
        </KapiPanelItem>
        <KapiPanelItem
          trailing={
            <KapiBadge size="sm" tone="neutral">
              {DESIGNACIONES.length}
            </KapiBadge>
          }
        >
          Historial de designaciones
        </KapiPanelItem>
      </KapiPanelList>
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
    </KapiContextSlot>
  );
};
