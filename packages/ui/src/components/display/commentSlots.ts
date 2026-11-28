import { defineSlots } from "../slotsLogic";

/**
 * Partes de `comment` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * `row` y `main` son dos partes y no una: `row` es la fila entera (avatar + contenido) y `main` sólo
 * la columna del contenido, que es la que se angosta. `replies` es el contenedor de las respuestas
 * anidadas, que lleva la sangría de un nivel.
 */
export const COMMENT_SLOTS = defineSlots("comment", {
  root: "kapi-comment",
  row: "kapi-comment__row",
  avatar: "kapi-comment__avatar",
  main: "kapi-comment__main",
  head: "kapi-comment__head",
  author: "kapi-comment__author",
  date: "kapi-comment__date",
  meta: "kapi-comment__meta",
  body: "kapi-comment__body",
  actions: "kapi-comment__actions",
  replies: "kapi-comment__replies"
} as const);
