import { defineSlots } from "../slotsLogic";

/**
 * Partes de `accentPicker` (ver `slotCatalog.ts`).
 *
 * `group` es el grupo de radios (el color del sistema y los presets); `custom` es la etiqueta del
 * selector de color nativo, que va afuera del grupo porque no es un radio.
 */
export const ACCENT_PICKER_SLOTS = defineSlots("accentPicker", {
  root: "kapi-accentpick",
  group: "kapi-accentpick__group",
  swatch: "kapi-accentpick__swatch",
  custom: "kapi-accentpick__custom",
  input: "kapi-accentpick__input"
} as const);
