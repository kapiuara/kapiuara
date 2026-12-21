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

/** `wrapLabels` del panel: el `wrap` por defecto de sus `KapiPanelItem`. Interno. */
export const PanelLabelWrapContext = createContext(false);

/**
 * Si el panel que contiene al componente está en modo mini: la app dibuja SU propia tira de 60px.
 *
 * El contenido propio tiene que llevar la clase `kapi-mini-keep` en su elemento raíz dentro del
 * panel. Sin ella no se ve: el modo mini oculta con `display: none` todo lo que no sea una pieza de
 * navegación de kapi, porque en 60px no entra un título ni un buscador. Es un `display: none`, así
 * que el síntoma engaña — el contenido está en el DOM y en pantalla no hay nada.
 *
 * ```tsx
 * const { mini, expand, tooltipSide } = useKapiPanelMini();
 * if (mini) {
 *   return (
 *     <ul className="kapi-mini-keep mi-tira">
 *       {items.map((it) => (
 *         <li key={it.id}>
 *           <KapiTooltip label={it.label} prefer={tooltipSide}>
 *             <button onClick={() => { ir(it.id); expand(); }}>{inicial(it.label)}</button>
 *           </KapiTooltip>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export const useKapiPanelMini = (): KapiPanelMiniState => useContext(KapiPanelMiniContext);
