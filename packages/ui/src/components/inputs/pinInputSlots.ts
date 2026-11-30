import { defineSlots } from "../slotsLogic";

/**
 * Partes de `pinInput` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `box` es cada caja de un carácter (una por unidad de `length`). El `<input type="hidden">` que emite
 * `name` para el `<form>` no es una parte: no se ve.
 */
export const PIN_INPUT_SLOTS = defineSlots("pinInput", {
  root: "kapi-pin",
  box: "kapi-pin__box"
} as const);
