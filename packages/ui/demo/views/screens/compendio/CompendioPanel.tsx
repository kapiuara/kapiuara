import { ArrowLeft, FileText, House, Search } from "lucide-react";
import {
  KapiContextSections,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelList,
  type KapiContextPanelSection
} from "@kapiuara/ui";
import { citaCorta } from "./compendioLogic";
import { POLITICAS } from "./mock";
import { DIGESTO_SECTIONS } from "./routes";
import { SCREEN_GROUP, type ScreenCtx } from "../screenCtx";

type PanelProps = { ctx: ScreenCtx; active: "inicio" | "buscador" | "política"; currentId?: string };

/** Cuántas políticas se listan en «Recientes». */
const RECIENTES = 5;

/** Panel de contexto común de las tres pantallas del Compendio. */
export const CompendioPanel = ({ ctx, active, currentId }: PanelProps) => {
  const go = (section: string, param?: string) => ctx.go(SCREEN_GROUP, section, param);

  const recientes: KapiContextPanelSection = {
    id: "recientes",
    label: "Políticas recientes",
    items: [...POLITICAS]
      .sort((a, b) => b.publicada.localeCompare(a.publicada) || a.id.localeCompare(b.id))
      .slice(0, RECIENTES)
      .map((n) => ({ id: n.id, label: citaCorta(n), detail: n.titulo }))
  };

  return (
    <KapiContextSlot title="Compendio" collapsedMode="mini">
      <KapiPanelList>
        {active === "política" && (
          <KapiPanelItem
            onClick={() => go(DIGESTO_SECTIONS.buscador)}
            trailing={<ArrowLeft size={14} strokeWidth={2} />}
          >
            Volver al buscador
          </KapiPanelItem>
        )}
        <KapiPanelItem
          active={active === "inicio"}
          onClick={() => go(DIGESTO_SECTIONS.inicio)}
          icon={<House size={15} strokeWidth={2} />}
        >
          Portada
        </KapiPanelItem>
        <KapiPanelItem
          active={active === "buscador"}
          onClick={() => go(DIGESTO_SECTIONS.buscador)}
          icon={<Search size={15} strokeWidth={2} />}
        >
          Buscar políticas
        </KapiPanelItem>
        <KapiPanelItem
          active={active === "política"}
          onClick={() => go(DIGESTO_SECTIONS.política, currentId)}
          icon={<FileText size={15} strokeWidth={2} />}
        >
          Política abierta
        </KapiPanelItem>
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiContextSections
        sections={[recientes]}
        {...(currentId ? { activeId: currentId } : {})}
        onSelect={(id) => go(DIGESTO_SECTIONS.política, id)}
      />
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
      <KapiPanelHint>
        Datos de ejemplo en memoria. La hoja del visor es simulada: una app real muestra el PDF con
        KapiFileViewer.
      </KapiPanelHint>
    </KapiContextSlot>
  );
};
