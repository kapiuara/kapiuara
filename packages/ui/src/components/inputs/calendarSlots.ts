import { defineSlots } from "../slotsLogic";

/**
 * Partes de `calendar` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * **Las clases son `kapi-dp__*` a propósito, y las comparten TRES componentes**: `KapiCalendar` (siempre
 * visible), `KapiDatePicker` y `KapiDateRangePicker` (que lo dibujan en su popup). Es el calendario
 * compartido, y la grilla (`KapiCalendarGrid`) ya emite las de los días para los tres. Cada componente
 * declara SU tabla con el MISMO valor de clase bajo su propio nombre, así el `data-slot` dice quién
 * dibujó el elemento (`calendar-day`, `datePicker-day`, `dateRangePicker-day`) y `.kapi-dp__day` sigue
 * alcanzando a los tres. Renombrar la clase a `kapi-cal__*` es un trabajo aparte sobre los tres.
 *
 * `root` es el contenedor: lleva `kapi-dp__cal` (la clase que en los pickers es la parte `calendar`) y,
 * además, `kapi-cal` (no es de elemento, así que no figura en la tabla: la suma el componente), que es
 * el gancho para estilarlo desde afuera.
 *
 * `prevMonth`/`nextMonth` son las dos flechas de la cabecera: comparten `kapi-dp__nav`, y cada una es su
 * propia parte para retocarlas por separado. `grid`, `row` (la de los encabezados y las de las semanas),
 * `weekday` (el encabezado de columna) y `day` los dibuja `KapiCalendarGrid`. El día elegido, hoy y los
 * de otro mes son MODIFICADORES de `day` (`--sel`, `--today`, `--out`), no partes.
 */
export const CALENDAR_SLOTS = defineSlots("calendar", {
  root: "kapi-dp__cal",
  head: "kapi-dp__head",
  prevMonth: "kapi-dp__nav",
  title: "kapi-dp__title",
  nextMonth: "kapi-dp__nav",
  grid: "kapi-dp__grid",
  row: "kapi-dp__row",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day"
} as const);
