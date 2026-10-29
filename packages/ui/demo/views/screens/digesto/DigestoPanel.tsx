import { Search } from "lucide-react";
import { KapiContextSlot, KapiPanelHint, KapiPanelItem, KapiPanelList } from "@kapiuara/ui";
import { DIGESTO_SECTIONS } from "./routes";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";

/** Panel de contexto de las pantallas del Digesto. */
export const DigestoPanel = ({ ctx }: { ctx: ScreenCtx }) => (
  <KapiContextSlot title="Digesto" collapsedMode="mini">
    <KapiPanelList>
      <KapiPanelItem
        active
        onClick={() => ctx.go(SCREEN_GROUP, DIGESTO_SECTIONS.buscador)}
        icon={<Search size={15} strokeWidth={2} />}
      >
        Buscar normas
      </KapiPanelItem>
    </KapiPanelList>
    <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
    <KapiPanelHint>Datos de ejemplo en memoria.</KapiPanelHint>
  </KapiContextSlot>
);
