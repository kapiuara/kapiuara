import { createContext, useContext } from "react";
import type { KapiTooltipSide } from "../overlays/KapiTooltip";

/** Estado del modo mini que el panel plegado comparte con sus ítems. */
export type KapiPanelMiniState = {
  /** El panel está plegado en modo mini: los ítems se dibujan como ícono + tooltip. */
  mini: boolean;
  /** Despliega el panel (p. ej. al tocar la cabecera de un grupo en mini). */
  expand: () => void;
  /** Lado donde abre el tooltip (hacia el contenido). */
  tooltipSide: KapiTooltipSide;
};

const NOT_MINI: KapiPanelMiniState = { mini: false, expand: () => {}, tooltipSide: "right" };

export const KapiPanelMiniContext = createContext<KapiPanelMiniState>(NOT_MINI);

/** Si el panel que contiene al componente está en modo mini (para contenido propio dentro del panel). */
export const useKapiPanelMini = (): KapiPanelMiniState => useContext(KapiPanelMiniContext);
