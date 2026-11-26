import { createContext, useContext } from "react";
import type { KapiTooltipSide } from "../overlays/KapiTooltip";

/** Estado del modo mini que el panel plegado comparte con sus ítems. */
export type KapiPanelMiniState = {
  /** El panel está plegado en modo mini: los ítems se dibujan como ícono + tooltip. */
  mini: boolean;
  /** Despliega el panel (p. ej. al tocar la cabecera de un grupo en mini). */
  expand: () => void;
  /**
   * Lado donde abre el tooltip (hacia el contenido). Va en la prop `prefer` de `KapiTooltip`, que
   * NO se llama `side`: el nombre de acá describe el dato, no la prop que lo recibe. Pasarlo como
   * `side` no es un error de tipos en JSX suelto —se va al passthrough nativo— y el tooltip cae en
   * su lado por defecto, que suele verse bien. Pasó en un consumidor y lo encontró recién `tsc`.
   */
  tooltipSide: KapiTooltipSide;
};

const NOT_MINI: KapiPanelMiniState = { mini: false, expand: () => {}, tooltipSide: "end" };

export const KapiPanelMiniContext = createContext<KapiPanelMiniState>(NOT_MINI);

/** Si el panel que contiene al componente está en modo mini (para contenido propio dentro del panel). */
export const useKapiPanelMini = (): KapiPanelMiniState => useContext(KapiPanelMiniContext);
