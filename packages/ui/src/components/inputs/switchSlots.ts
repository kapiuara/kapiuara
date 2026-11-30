import { defineSlots } from "../slotsLogic";

/**
 * Partes de `switch` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: el `<label>` raíz lleva una clase u otra según tenga texto. Sin `label` es el propio
 * interruptor (`kapi-switch`); con `label` es el campo (`kapi-switchfield`) y el interruptor pasa a un
 * `<span>` interior. Lo decide el componente, así que la tabla no puede fijar una sola.
 *
 * `control` es ese `<span class="kapi-switch">`: SÓLO existe con `label`. Sin `label` no hay elemento
 * aparte (el control es la raíz), así que `switch-control` no aparece en el DOM.
 */
export const SWITCH_SLOTS = defineSlots("switch", {
  root: null,
  control: "kapi-switch",
  track: "kapi-switch__track"
} as const);
