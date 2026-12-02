// Lógica pura de la cabecera de app (KapiAppBar) y de las piezas que se compactan con ella.

/**
 * Cuándo se compacta una pieza del chrome (la cabecera esconde el título y la navegación; el botón de
 * cuenta queda en el avatar solo). `"auto"`: en el celular (≤ 768px, el mismo corte que el shell);
 * `true`: siempre; `false`: nunca.
 */
export type KapiCompact = boolean | "auto";

/** Valor de `data-compact`: el CSS decide con él, así funciona igual en el servidor. */
export const compactMode = (compact: KapiCompact | undefined): "auto" | "always" | "never" =>
  compact === true ? "always" : compact === false ? "never" : "auto";
