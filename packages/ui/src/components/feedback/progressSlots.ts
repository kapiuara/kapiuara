import { defineSlots } from "../slotsLogic";

/**
 * Partes de `progress` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la clase base y sus modificadores (`--circle`, `--<tono>`, tamaño) los arma
 * `progressClasses` (`progressLogic.ts`), que es la que conoce el tono y la familia; el componente se
 * la pasa a `slot()` como clase extra. Las partes que existen dependen de la forma: `head`, `value`,
 * `bar` y `fill` son de la barra; `ring`, `track`, `arc` y `center` del anillo; `label` es de las dos.
 */
export const PROGRESS_SLOTS = defineSlots("progress", {
  root: null,
  head: "kapi-progress__head",
  label: "kapi-progress__label",
  value: "kapi-progress__value",
  bar: "kapi-progress__bar",
  fill: "kapi-progress__fill",
  ring: "kapi-progress__ring",
  track: "kapi-progress__track",
  arc: "kapi-progress__arc",
  center: "kapi-progress__center"
} as const);
