import { defineSlots } from "../slotsLogic";

/**
 * Partes de `calendar` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * TRES TABLAS SOBRE EL MISMO BLOQUE `kapi-dp`, UNA POR DUEÑO (`calendar`, `datePicker`,
 * `dateRangePicker`), y no una sola con el nombre del marcado. La pregunta que decide es si el
 * renderer interno PUEDE recibir las partes ya resueltas del dueño: `KapiCalendarGrid` es un
 * componente propio del repo, así que sí, y las recibe como prop obligatoria sin default
 * (`KapiCalendarGridSlots`). Con una tabla única los tres dueños quedarían sin puerta de entrada
 * para `classNames` —habría que inventar una segunda prop— y el `data-slot` no diría qué componente
 * dibujó el elemento. Es el precedente de `renderCell`/`bodyCell` y de `CtxSlidingList`, no el de
 * `kapi-ctxmenu`/`kapi-tablefoot`, que son los casos donde el renderer no reenvía `data-*`.
 *
 * El chrome de `KapiCalendar` usa clases `kapi-dp__*` a propósito (son las del calendario
 * compartido; ver su JSDoc), así que las clases de estas tres tablas se repiten. Eso NO es un
 * conflicto: cada elemento lo dibuja un solo dueño y lleva un solo `data-slot`.
 *
 * `root` es el elemento `.kapi-dp__cal`, que además lleva `.kapi-cal` (la clase de escape sin estilo
 * propio que el componente ofrece para apuntarlo desde afuera): la clase de la parte es la que algún
 * CSS dibuja, y `.kapi-cal` sigue sumándose como clase extra.
 *
 * `nav` son los DOS botones de mes (anterior y siguiente): comparten clase y función, y se
 * distinguen por su nombre accesible, como `link` en los pickers o `day` en la grilla.
 */
export const CALENDAR_SLOTS = defineSlots("calendar", {
  root: "kapi-dp__cal",
  header: "kapi-dp__head",
  nav: "kapi-dp__nav",
  title: "kapi-dp__title",
  grid: "kapi-dp__grid",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day"
} as const);
