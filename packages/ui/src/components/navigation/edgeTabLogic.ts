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
 * Arma la variable de posición. Un número es px; un string pasa tal cual, porque el caso normal es
 * un porcentaje (`"50%"`).
 *
 * Ojo con el filo conocido de los largos: un número dentro de un string (`"50"`) no lleva unidad,
 * el CSSOM lo descarta en silencio y la propiedad queda vacía. Por eso el número entra como número
 * y la unidad la pone `lengthValue`, nunca quien llama.
 */
export const edgeTabVars = (offset: number | string): EdgeTabVars => ({
  "--kapi-edgetab-offset": lengthValue(offset) ?? "50%"
});
