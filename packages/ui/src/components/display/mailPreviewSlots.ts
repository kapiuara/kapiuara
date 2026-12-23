import { defineSlots } from "../slotsLogic";

/**
 * Partes de `mailPreview` (ver `slotCatalog.ts`). `header` lleva `subject` y `sender`; `bar`, los
 * selectores de formato, ancho y tema; `images`, el interruptor de las imágenes remotas. En `stage` va
 * `frame` (el iframe), `text` (la versión en texto) o `skeleton`, y debajo `note`, el aviso del modo oscuro.
 */
export const MAIL_PREVIEW_SLOTS = defineSlots("mailPreview", {
  root: "kapi-mailpreview",
  header: "kapi-mailpreview__header",
  subject: "kapi-mailpreview__subject",
  sender: "kapi-mailpreview__sender",
  bar: "kapi-mailpreview__bar",
  images: "kapi-mailpreview__images",
  stage: "kapi-mailpreview__stage",
  frame: "kapi-mailpreview__frame",
  text: "kapi-mailpreview__text",
  skeleton: "kapi-mailpreview__skeleton",
  note: "kapi-mailpreview__note"
} as const);
