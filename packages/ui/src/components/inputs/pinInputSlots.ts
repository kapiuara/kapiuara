import { defineSlots } from "../slotsLogic";

/** Partes de `pinInput` (ver `slotCatalog.ts`). `box` es cada casilla: hay una por carácter. */
export const PIN_INPUT_SLOTS = defineSlots("pinInput", {
  root: "kapi-pin",
  box: "kapi-pin__box"
} as const);
