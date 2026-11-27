import { defineSlots } from "../slotsLogic";

/**
 * Partes de `loading` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Mismo reparto que `modal`: `overlay` es el `<dialog>` que cubre la pantalla y `root` es la tarjeta del
 * spinner, la que recibe `className`/`style`/`id`. El spinner (`.kapi-spinner`) es una clase compartida
 * de la librería, no una parte de este componente.
 *
 * `KapiDialogHost` dibuja la misma capa para `kapiLoading()`, así que usa esta tabla.
 */
export const LOADING_SLOTS = defineSlots("loading", {
  overlay: "kapi-loading-overlay",
  root: "kapi-loading",
  message: "kapi-loading__msg"
} as const);
