import { defineSlots } from "../slotsLogic";

/**
 * Partes de `datePicker` (ver `slotCatalog.ts` para el contrato, y `calendarSlots.ts` para por qué
 * el bloque `kapi-dp` tiene una tabla por dueño en vez de una sola).
 *
 * `root` es la clase plana del bloque (`.kapi-dp`); sus modificadores (`--chip`, `--readonly`) los
 * sigue sumando el componente.
 *
 * `label` sólo existe en la variante chip (en un campo la etiqueta la dibuja el `KapiField`), y
 * `time`/`timeColumns`/`timeColumn`/`timeOption` sólo con `mode="time"` o `"datetime"`.
 *
 * `reason` es el motivo de un texto que no se aceptó: sólo existe si el campo no tiene `label` propio.
 *
 * `link` son los dos botones del pie («Borrar» y «Hoy»): misma clase, misma función, se distinguen
 * por su texto.
 */
export const DATE_PICKER_SLOTS = defineSlots("datePicker", {
  root: "kapi-dp",
  field: "kapi-dp__field",
  label: "kapi-dp__label",
  input: "kapi-dp__input",
  toggle: "kapi-dp__toggle",
  reason: "kapi-dp__reason",
  popover: "kapi-dp__pop",
  calendar: "kapi-dp__cal",
  header: "kapi-dp__head",
  nav: "kapi-dp__nav",
  title: "kapi-dp__title",
  grid: "kapi-dp__grid",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day",
  footer: "kapi-dp__foot",
  link: "kapi-dp__link",
  time: "kapi-dp__time",
  timeColumns: "kapi-dp__time-cols",
  timeColumn: "kapi-dp__time-col",
  timeOption: "kapi-dp__time-opt"
} as const);
