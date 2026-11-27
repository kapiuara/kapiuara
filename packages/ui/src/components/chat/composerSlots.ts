import { defineSlots } from "../slotsLogic";

/** Partes de `composer` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const COMPOSER_SLOTS = defineSlots("composer", {
  root: "kapi-chatcomposer",
  field: "kapi-chatcomposer__field",
  side: "kapi-chatcomposer__side",
  input: "kapi-chatcomposer__input",
  send: "kapi-chatcomposer__send"
} as const);
