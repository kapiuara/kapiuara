import { defineSlots } from "../slotsLogic";

/**
 * Partes de `field` (ver `slotCatalog.ts` para el contrato).
 *
 * Sólo `required`. La etiqueta y la ayuda se alcanzan por su elemento (`> label`) o por su clase de
 * receta (`kapi-help`, que arma `helpClasses` y comparte con los estados), así que declararlas
 * metería al contrato una primitiva compartida.
 *
 * El asterisco de obligatorio sí es una parte propia: antes salía como nodo de texto suelto dentro
 * del `<label>` y no había forma de pintarlo, espaciarlo ni cambiarlo sin tocar el texto de la
 * etiqueta entera. Lleva `aria-hidden` porque es decoración: el control ya avisa con `aria-required`.
 */
export const FIELD_SLOTS = defineSlots("field", {
  required: "kapi-field__req"
} as const);
