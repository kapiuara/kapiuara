import type { ReactNode } from "react";
import type { ScreenCtx } from "../screenCtx";
import { BuscadorView } from "./BuscadorView";
import { InicioView } from "./InicioView";
import { CompendioPanel } from "./CompendioPanel";
import { PoliticaView } from "./PoliticaView";
import { DIGESTO_SECTIONS, politicaDeRuta } from "./routes";

/** Pantallas del Compendio (portada, buscador de políticas y visor), o `null` si la sección no es suya. */
export const renderCompendio = (
  section: string,
  param: string,
  ctx: ScreenCtx
): { panel: ReactNode; content: ReactNode } | null => {
  switch (section) {
    case DIGESTO_SECTIONS.inicio:
      return { panel: <CompendioPanel ctx={ctx} active="inicio" />, content: <InicioView ctx={ctx} /> };
    case DIGESTO_SECTIONS.buscador:
      return {
        panel: <CompendioPanel ctx={ctx} active="buscador" />,
        // `key`: llegar desde la portada con otra búsqueda reinicia el estado del buscador.
        content: <BuscadorView key={param} ctx={ctx} param={param} />
      };
    case DIGESTO_SECTIONS.política: {
      const política = politicaDeRuta(param);
      return {
        panel: <CompendioPanel ctx={ctx} active="política" currentId={política.id} />,
        // `key`: al cambiar de política el visor vuelve a la página 1 y al 100%.
        content: <PoliticaView key={política.id} política={política} ctx={ctx} />
      };
    }
    default:
      return null;
  }
};
