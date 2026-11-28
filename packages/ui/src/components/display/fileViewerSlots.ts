import { defineSlots } from "../slotsLogic";

/**
 * Partes de `fileViewer` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que
 * su CSS lo siga.
 *
 * `frame` es el `<object>` del PDF Y el `<iframe>` del texto: es el mismo marco del documento, con
 * la misma clase y el mismo tamaño, así que son una sola parte. `image` es la otra forma del cuerpo
 * (su clase es `__img`, abreviada; el nombre de la parte no lo está, como `codeBlock.numbers`).
 *
 * Las cuatro partes `fallback*` son el aviso de "no se puede mostrar": se dibuja suelto cuando el
 * archivo no se puede mostrar y además DENTRO del `<object>` del PDF, como contenido alternativo del
 * navegador sin visor.
 */
export const FILE_VIEWER_SLOTS = defineSlots("fileViewer", {
  root: "kapi-file-viewer",
  bar: "kapi-file-viewer__bar",
  name: "kapi-file-viewer__name",
  actions: "kapi-file-viewer__actions",
  body: "kapi-file-viewer__body",
  frame: "kapi-file-viewer__frame",
  image: "kapi-file-viewer__img",
  fallback: "kapi-file-viewer__fallback",
  fallbackIcon: "kapi-file-viewer__fallback-icon",
  fallbackName: "kapi-file-viewer__fallback-name",
  fallbackText: "kapi-file-viewer__fallback-text"
} as const);
