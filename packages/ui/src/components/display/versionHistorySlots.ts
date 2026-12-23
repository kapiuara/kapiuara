import { defineSlots } from "../slotsLogic";

/**
 * Partes de `versionHistory` (ver `slotCatalog.ts`). En cada versión, dentro de un `KapiTimeline`, van
 * `title`, `meta` (quién y cuándo), `note` y `actions`. `more` es el pie con «Cargar más» y `skeleton`, la
 * carga inicial. En los diálogos, `content` es la caja del texto cargado, `text` el texto de una versión y
 * `sides` los dos selectores de la comparación.
 */
export const VERSION_HISTORY_SLOTS = defineSlots("versionHistory", {
  root: "kapi-versions",
  title: "kapi-versions__title",
  meta: null,
  note: "kapi-versions__note",
  actions: "kapi-versions__actions",
  more: "kapi-versions__more",
  skeleton: "kapi-versions__skeleton",
  content: "kapi-versions__content",
  text: "kapi-versions__text",
  sides: "kapi-versions__sides"
} as const);
