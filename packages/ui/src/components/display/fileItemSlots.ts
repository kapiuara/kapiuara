import { defineSlots } from "../slotsLogic";

/**
 * Partes de `fileItem` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * El `<li>` lleva la clase fija `kapi-file`; el modificador del tipo de archivo
 * (`kapi-file__icon--pdf`…) va como clase extra del ícono, no como parte.
 *
 * `name` es el nombre del archivo, sea texto o botón (con `onOpen`): es el mismo lugar del dibujo y
 * el modificador `--btn` se suma como clase extra. No son partes el envoltorio de cada dato de la
 * línea de metadatos ni el separador `·`: están en `NOT_A_SLOT` con el motivo.
 */
export const FILE_ITEM_SLOTS = defineSlots("fileItem", {
  root: "kapi-file",
  icon: "kapi-file__icon",
  body: "kapi-file__body",
  name: "kapi-file__name",
  meta: "kapi-file__meta",
  status: "kapi-file__status",
  actions: "kapi-file__actions"
} as const);
