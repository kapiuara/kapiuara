import { createContext, useContext } from "react";
import type { CapyTooltipSide } from "../overlays/CapyTooltip";

/** Estado del modo mini que el panel plegado comparte con sus ítems. */
export type CapyPanelMiniState = {
  /** El panel está plegado en modo mini: los ítems se dibujan como ícono + tooltip. */
  mini: boolean;
  /** Despliega el panel (p. ej. al tocar la cabecera de un grupo en mini). */
  expand: () => void;
  /** Lado donde abre el tooltip (hacia el contenido). */
  tooltipSide: CapyTooltipSide;
};

const NOT_MINI: CapyPanelMiniState = { mini: false, expand: () => {}, tooltipSide: "right" };

export const CapyPanelMiniContext = createContext<CapyPanelMiniState>(NOT_MINI);

/** Si el panel que contiene al componente está en modo mini (para contenido propio dentro del panel). */
export const useCapyPanelMini = (): CapyPanelMiniState => useContext(CapyPanelMiniContext);
