import { defineSlots } from "../slotsLogic";

/**
 * Partes de `fileUpload` (ver `slotCatalog.ts`).
 *
 * `root` y `dropzone` son DOS partes porque son dos elementos: el `root` apila la zona, el input y
 * la lista, y el `dropzone` es la caja punteada que recibe el clic, el arrastre y el pegado. Pintar
 * el borde de la zona no tiene por qué mover la lista de archivos.
 *
 * `input` es el `<input type="file">` oculto, que vive FUERA de la zona a propósito: un control
 * dentro de un `role="button"` sería un interactivo anidado.
 *
 * La barra de progreso (`kapi-upload__progress`) NO es una parte: la dibuja un `KapiProgress`, que ya
 * lleva su propio `data-slot`.
 *
 * `status` es el texto visible del estado de una fila (el mensaje del fallo, o «Subiendo…» sin
 * barra) y `retry` el botón de reintentar de una fila fallida. La región viva que anuncia el cambio
 * de estado NO es una parte: es un `kapi-sr-only`, no hay nada que pintarle.
 */
export const FILE_UPLOAD_SLOTS = defineSlots("fileUpload", {
  root: "kapi-upload-wrap",
  dropzone: "kapi-upload",
  icon: "kapi-upload__ico",
  body: "kapi-upload__body",
  title: "kapi-upload__t",
  hint: "kapi-upload__s",
  input: "kapi-upload__input",
  list: "kapi-upload__list",
  file: "kapi-upload__file",
  fileIcon: "kapi-upload__fileico",
  name: "kapi-upload__name",
  size: "kapi-upload__size",
  status: "kapi-upload__status",
  retry: "kapi-upload__retry"
} as const);
