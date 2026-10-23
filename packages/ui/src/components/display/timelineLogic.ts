export type KapiuaraTimelineTone = "primary" | "success" | "info" | "warning" | "danger" | "muted";

/** Clase del punto según el tono (default `primary`). */
export const timelineDotClass = (tone: KapiuaraTimelineTone = "primary"): string =>
  `kapiuara-tl-dot kapiuara-timeline__dot--${tone}`;

/** El último ítem no dibuja el conector hacia abajo. */
export const showConnector = (index: number, total: number): boolean => index < total - 1;
