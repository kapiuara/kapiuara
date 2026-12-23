import { defineSlots } from "../slotsLogic";

/**
 * Partes de `blockEditor` (ver `slotCatalog.ts`).
 *
 * Cada bloque es un `item`. Arriba va `header`: `title` (el botón que lo abre, con `icon`,
 * `label`, `summary` y `chevron`) y `actions`, donde `moves` son las flechas. Debajo, `error` y, abierto,
 * `body`. `removed` ofrece deshacer en el lugar del que se quitó, y `footer` tiene «Agregar bloque» y `limit`.
 */
export const BLOCK_EDITOR_SLOTS = defineSlots("blockEditor", {
  root: "kapi-blockeditor",
  list: "kapi-blockeditor__list",
  item: "kapi-blockeditor__item",
  header: "kapi-blockeditor__header",
  title: "kapi-blockeditor__title",
  icon: "kapi-blockeditor__icon",
  label: "kapi-blockeditor__label",
  summary: "kapi-blockeditor__summary",
  chevron: "kapi-blockeditor__chevron",
  actions: "kapi-blockeditor__actions",
  moves: "kapi-blockeditor__moves",
  error: "kapi-blockeditor__error",
  body: "kapi-blockeditor__body",
  removed: "kapi-blockeditor__removed",
  footer: "kapi-blockeditor__footer",
  limit: null
} as const);
