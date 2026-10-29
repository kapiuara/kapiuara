import type { ReactNode } from "react";
import type { ScreenCtx } from "../screenCtx";
import { BuscadorView } from "./BuscadorView";
import { InicioView } from "./InicioView";
import { DigestoPanel } from "./DigestoPanel";
import { NormaView } from "./NormaView";
import { DIGESTO_SECTIONS, normaDeRuta } from "./routes";

/** Pantallas del Digesto (portada, buscador de normas y visor), o `null` si la sección no es suya. */
export const renderDigesto = (
  section: string,
  param: string,
  ctx: ScreenCtx
): { panel: ReactNode; content: ReactNode } | null => {
  switch (section) {
    case DIGESTO_SECTIONS.inicio:
      return { panel: <DigestoPanel ctx={ctx} active="inicio" />, content: <InicioView ctx={ctx} /> };
    case DIGESTO_SECTIONS.buscador:
      return {
        panel: <DigestoPanel ctx={ctx} active="buscador" />,
        // `key`: llegar desde la portada con otra búsqueda reinicia el estado del buscador.
        content: <BuscadorView key={param} ctx={ctx} param={param} />
      };
    case DIGESTO_SECTIONS.norma: {
      const norma = normaDeRuta(param);
      return {
        panel: <DigestoPanel ctx={ctx} active="norma" currentId={norma.id} />,
        // `key`: al cambiar de norma el visor vuelve a la página 1 y al 100%.
        content: <NormaView key={norma.id} norma={norma} ctx={ctx} />
      };
    }
    default:
      return null;
  }
};
