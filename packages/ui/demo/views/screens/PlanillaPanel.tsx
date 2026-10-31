import {
  KapiBadge,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { SCREEN_GROUP, type ScreenCtx } from "./screenCtx";
import "./screens.css";

/** Panel contextual de la planilla: su propio flujo y la vuelta al trámite que la originó. */
export const PlanillaPanel = ({ ctx }: { ctx: ScreenCtx }) => (
  <KapiContextSlot title="Planilla de asistencia">
    <KapiPanelLabel>La planilla</KapiPanelLabel>
    <KapiPanelList>
      <KapiPanelItem active>Notas</KapiPanelItem>
      <KapiPanelItem trailing={<KapiBadge size="sm">3</KapiBadge>}>Adjuntos</KapiPanelItem>
      <KapiPanelItem>Versiones</KapiPanelItem>
      <KapiPanelItem
        trailing={
          <KapiBadge size="sm" variant="success">
            2
          </KapiBadge>
        }
      >
        Firmas
      </KapiPanelItem>
    </KapiPanelList>
    <KapiPanelDivider />
    <KapiPanelLabel>Volver a</KapiPanelLabel>
    <KapiPanelList>
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "responsable")}>Panel responsable</KapiPanelItem>
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "tramites")}>Listado de trámites</KapiPanelItem>
    </KapiPanelList>
    <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
  </KapiContextSlot>
);
