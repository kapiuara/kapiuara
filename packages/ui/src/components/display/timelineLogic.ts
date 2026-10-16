export type CapyTimelineTone = "primary" | "success" | "info" | "warning" | "danger" | "muted";

/** Clase del punto según el tono (default `primary`). */
export const timelineDotClass = (tone: CapyTimelineTone = "primary"): string =>
  `capy-tl-dot capy-timeline__dot--${tone}`;

/** El último ítem no dibuja el conector hacia abajo. */
export const showConnector = (index: number, total: number): boolean => index < total - 1;
