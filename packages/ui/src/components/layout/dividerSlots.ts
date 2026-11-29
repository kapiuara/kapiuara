import { defineSlots } from "../slotsLogic";

/**
 * Partes de `divider` (ver `slotCatalog.ts` para el contrato).
 *
 * Sin `root`, y no por una receta: son DOS raíces distintas. El separador pelado lleva la clase que
 * arma `dividerClasses` (`kapi-divider` más sus modificadores) y el separador con `label` lleva
 * `kapi-divider-labeled`, que es un layout flex. Un `data-slot="divider"` que apareciera sólo en la
 * forma con texto contestaría mal la pregunta que el atributo existe para contestar. `className`
 * sigue llegando a la raíz en las dos formas.
 *
 * Las dos líneas de la forma con texto tampoco son una parte: su clase es `kapi-divider`, la MISMA
 * primitiva que es la raíz del separador pelado, así que no es una clase propia de la parte —
 * declararla metería al contrato una primitiva compartida y pondría en rojo a este propio archivo,
 * que la escribe en `dividerClasses` (regla 3 de `slotCoverage.test.ts`). Se siguen alcanzando con
 * `.kapi-divider-labeled > .kapi-divider`, como ya hace el CSS del paquete.
 */
export const DIVIDER_SLOTS = defineSlots("divider", {
  text: "kapi-divider-labeled__text"
} as const);
