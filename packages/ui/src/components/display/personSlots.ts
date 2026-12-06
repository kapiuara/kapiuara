import { defineSlots } from "../slotsLogic";

/**
 * Partes de `person` (ver `slotCatalog.ts` para el contrato). Vive junto al componente.
 *
 * `avatar` es el `KapiAvatar` (con su propia clase, `kapi-avatar`), `text` la columna de texto, `name`
 * el nombre y `detail` la línea de abajo (correo, cargo).
 */
export const PERSON_SLOTS = defineSlots("person", {
  root: "kapi-person",
  avatar: null,
  text: "kapi-person__text",
  name: "kapi-person__name",
  detail: "kapi-person__detail"
} as const);
