import { defineSlots } from "../slotsLogic";

/** Partes de `modal` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const MODAL_SLOTS = defineSlots("modal", {
  overlay: "kapi-modal-overlay",
  root: "kapi-modal",
  header: "kapi-modal__head",
  title: "kapi-modal__title",
  subtitle: "kapi-modal__sub",
  close: "kapi-modal__x",
  body: "kapi-modal__body",
  footer: "kapi-modal__foot"
} as const);
