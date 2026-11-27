import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tour` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Ojo con la raíz: `className`/`style`/`id` de `KapiTour` van al popover del paso (`pop`), no a `root`
 * (la capa que cubre la pantalla). Los botones "Atrás"/"Siguiente" usan las clases de `.kapi-btn`, que
 * son de otro componente, y no son partes de acá.
 */
export const TOUR_SLOTS = defineSlots("tour", {
  root: "kapi-tour",
  highlight: "kapi-tour__hl",
  pop: "kapi-tour__pop",
  close: "kapi-tour__x",
  title: "kapi-tour__title",
  description: "kapi-tour__desc",
  foot: "kapi-tour__foot",
  progress: "kapi-tour__prog",
  footActions: "kapi-tour__foot-actions"
} as const);
