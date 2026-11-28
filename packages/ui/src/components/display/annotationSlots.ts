import { defineSlots } from "../slotsLogic";

/**
 * Partes de `annotation` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que
 * su CSS lo siga.
 *
 * `root` es el TÉRMINO resaltado (el `<span>`, o el `<button>` si es clickeable), que es donde caen
 * `className` y el resto de los atributos. Va `null` porque su clase base y sus modificadores (tono,
 * subrayado, clickeable) los arma `annotationClasses` (`annotationLogic.ts`), la única que conoce el
 * tono y la familia; el componente se la pasa a `slot()` como clase extra. El caso de `progress`.
 *
 * `pop`, `title` y `body` existen sólo en modo popover (con la prop `popover`, o con un `info` que no
 * es texto plano): en modo tooltip la burbuja la dibuja `KapiTooltip` con sus propias clases.
 */
export const ANNOTATION_SLOTS = defineSlots("annotation", {
  root: null,
  pop: "kapi-annotation__pop",
  title: "kapi-annotation__title",
  body: "kapi-annotation__body"
} as const);
