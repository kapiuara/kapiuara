// Lógica pura de `KapiEdgeTab`: la variable de posición que lee su CSS.

import { lengthValue } from "../layout/layoutPrimitives";

/** Lado lógico del marcador. Lo resuelve el CSS con propiedades lógicas, no el JS. */
export type EdgeTabSide = "start" | "end";

/** Variable que el CSS de `KapiEdgeTab` lee para ubicarse sobre el borde. */
export type EdgeTabVars = {
  /** Distancia desde el borde superior de la ventana. */
  "--kapi-edgetab-offset": string;
};

/**
 * Posición por defecto: el medio de la ventana. Vive acá y no en el componente para que el default
 * de la prop y la red de abajo sean el MISMO valor; escrito dos veces, se desincroniza en el primer
 * cambio. No se reexporta en el barril a propósito: es un detalle de este componente, no API.
 */
export const EDGE_TAB_DEFAULT_OFFSET = "50%";

/**
 * Arma la variable de posición. Un número es px; un string pasa tal cual, porque el caso normal es
 * un porcentaje (`"50%"`).
 *
 * Ojo con el filo conocido de los largos: un número dentro de un string (`"50"`) no lleva unidad,
 * el CSSOM lo descarta en silencio y la propiedad queda vacía. Por eso el número entra como número
 * y la unidad la pone `lengthValue`, nunca quien llama.
 *
 * La red usa `||` y no `??`, y la diferencia importa: `lengthValue` sólo devuelve `undefined` si le
 * dan `undefined`, que esta firma no acepta, así que con `??` la rama era **inalcanzable** —código
 * muerto que ningún test podía cubrir, como marcó la revisión—. Lo que sí puede llegar desde JS sin
 * tipos es un string vacío, y `""` como valor de la variable deja al CSS sin posición.
 */
export const edgeTabVars = (offset: number | string): EdgeTabVars => ({
  "--kapi-edgetab-offset": lengthValue(offset) || EDGE_TAB_DEFAULT_OFFSET
});
