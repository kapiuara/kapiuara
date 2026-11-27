import { defineSlots } from "../slotsLogic";

/**
 * Partes de `imageViewer` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * El componente se llama `imageViewer` y no `imgViewer` aunque su bloque CSS sea `kapi-imgviewer`: el
 * nombre del catálogo es el del componente (`KapiImageViewer`), como `offlineBanner` o `unsavedBar`, y el
 * valor de cada parte es la clase que ya tenía. Elegirlo mal acá es un breaking, porque viaja al `data-slot`.
 *
 * `stage` es el `KapiViewport` interior: ese elemento es a la vez la raíz de un `viewport` y el escenario
 * de este visor, y lleva el `data-slot` de éste (ver el comentario de `KapiViewport`). `prev` y `next` sólo
 * existen con más de una imagen; `count` también; `caption` sólo si la imagen trae pie.
 */
export const IMAGE_VIEWER_SLOTS = defineSlots("imageViewer", {
  root: "kapi-imgviewer",
  bar: "kapi-imgviewer__bar",
  title: "kapi-imgviewer__title",
  count: "kapi-imgviewer__count",
  stage: "kapi-imgviewer__stage",
  img: "kapi-imgviewer__img",
  prev: "kapi-imgviewer__prev",
  next: "kapi-imgviewer__next",
  caption: "kapi-imgviewer__caption"
} as const);
