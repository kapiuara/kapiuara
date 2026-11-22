export type KapiTimelineTone = "primary" | "success" | "info" | "warning" | "danger" | "muted";

/**
 * Clase del punto según el tono (default `primary`).
 *
 * NO acepta una familia propia de la app, a diferencia de los otros once componentes con `tone`, y
 * el motivo es estructural: acá el tono es POR ÍTEM, así que `useToneLook` —que es un hook— no se
 * puede llamar dentro del `map` que dibuja los puntos. Hace falta un resolver que la maquinaria de
 * familias todavía no expone; se suma cuando exista, no antes, porque una clase `--family` sin sus
 * variables deja el punto sin color, que es peor que el estado actual.
 */
export const timelineDotClass = (tone: KapiTimelineTone = "primary"): string =>
  `kapi-tl-dot kapi-timeline__dot--${tone}`;

/** El último ítem no dibuja el conector hacia abajo. */
export const showConnector = (index: number, total: number): boolean => index < total - 1;
