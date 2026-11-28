import { defineSlots } from "../slotsLogic";

/**
 * Partes de `collapsiblePanel` (ver `slotCatalog.ts` para el contrato). Vive junto al componente.
 *
 * El panel tiene dos caras y las dos se dibujan: `strip` es la tira angosta que queda cuando está
 * plegado y `head`/`body` el panel abierto. Son partes distintas porque un consumidor que retoca el
 * panel abierto casi nunca quiere el mismo tratamiento en la tira de 48px.
 *
 * `fold` es el botón de plegar, que aparece en las dos caras. El botón de la tira NO es una parte de
 * acá: lo dibuja `KapiCollapsiblePanelStripButton`, un componente aparte que el consumidor usa
 * directamente y que ya recibe su propio `className` (ver `NOT_A_SLOT`).
 */
export const COLLAPSIBLE_PANEL_SLOTS = defineSlots("collapsiblePanel", {
  root: "kapi-cpanel",
  strip: "kapi-cpanel__strip",
  fold: "kapi-cpanel__fold",
  head: "kapi-cpanel__head",
  header: "kapi-cpanel__header",
  body: "kapi-cpanel__body"
} as const);
