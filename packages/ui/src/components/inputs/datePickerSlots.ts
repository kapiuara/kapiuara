import { defineSlots } from "../slotsLogic";

/**
 * Partes de `datePicker` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las clases `kapi-dp__*` del calendario (`calendar`, `head`, `prevMonth`, `title`, `nextMonth`, `grid`,
 * `row`, `weekday`, `day`) las comparten `KapiCalendar` y `KapiDateRangePicker`: ver `calendarSlots.ts`.
 * Acá llevan el mismo valor bajo el nombre `datePicker`.
 *
 * `root` es el envoltorio (recibe `className`/`style`; con `variant="chip"` suma `kapi-dp--chip`) y `field`
 * la fila del campo (`label`, `input` y `toggle`), que en el chip suma `kapi-filterchip`. El resto es el
 * popup (`pop`, con `--up` cuando abre hacia arriba) y sus dos paneles: el calendario (`mode` con fecha) y,
 * con hora, el selector de hora (`time`: dos columnas, `timeColumn`, de opciones `timeOption`; la elegida
 * suma `--sel`). `clear` y `today` son los dos enlaces del pie (`foot`): comparten `kapi-dp__link`.
 */
export const DATE_PICKER_SLOTS = defineSlots("datePicker", {
  root: "kapi-dp",
  field: "kapi-dp__field",
  label: "kapi-dp__label",
  input: "kapi-dp__input",
  toggle: "kapi-dp__toggle",
  pop: "kapi-dp__pop",
  calendar: "kapi-dp__cal",
  head: "kapi-dp__head",
  prevMonth: "kapi-dp__nav",
  title: "kapi-dp__title",
  nextMonth: "kapi-dp__nav",
  grid: "kapi-dp__grid",
  row: "kapi-dp__row",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day",
  foot: "kapi-dp__foot",
  clear: "kapi-dp__link",
  today: "kapi-dp__link",
  time: "kapi-dp__time",
  timeColumns: "kapi-dp__time-cols",
  timeColumn: "kapi-dp__time-col",
  timeOption: "kapi-dp__time-opt"
} as const);
