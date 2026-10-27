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

/** Panel contextual del acta: su propio flujo y la vuelta al trámite que la originó. */
export const ActaPanel = ({ ctx }: { ctx: ScreenCtx }) => (
  <KapiContextSlot title="Acta de examen">
    <KapiPanelLabel>El acta</KapiPanelLabel>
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
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "docente")}>Panel docente</KapiPanelItem>
      <KapiPanelItem onClick={() => ctx.go(SCREEN_GROUP, "tramites")}>Listado de trámites</KapiPanelItem>
    </KapiPanelList>
    <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
  </KapiContextSlot>
);
