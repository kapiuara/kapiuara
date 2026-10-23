/** Textos compartidos por los enlaces del DS: clave `link` del registro. */
export type KapiLinkLabels = {
  /** Aviso para lectores de pantalla en los enlaces con `newTab`. */
  newTab: string;
};

export const DEFAULT_LINK_LABELS: KapiLinkLabels = { newTab: "(se abre en una pestaña nueva)" };
