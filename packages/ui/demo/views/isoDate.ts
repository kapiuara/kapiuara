const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Una fecha ya construida a `dd/mm/aaaa`, con los getters **locales**. Vive acá y no en `mock/tramites.ts`
 * porque formatear fechas no es parte de ningún dato de ejemplo: el mock la importa de acá, y no al revés.
 */
export const formatDayNumeric = (date: Date): string =>
  `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

/**
 * `yyyy-mm-dd` (lo que emite una faceta `date`) a `dd/mm/aaaa`, que es lo que ve el usuario. El valor ISO
 * sigue siendo el que viaja al backend; esto es sólo para mostrar. Un texto que no es un día ISO se
 * devuelve tal cual, para no esconder un dato raro detrás de un "NaN/NaN/NaN".
 *
 * Dos trampas, las dos resueltas acá:
 * - `formatDate` (`src/hooks/dateFormat.ts`) con `"es"` y su `dateStyle: "medium"` por defecto da
 *   `12 mar 2026`, no `12/03/2026`. Por eso se arma el formato numérico a mano, sin depender de las
 *   reglas de ICU del navegador.
 * - `new Date("2026-10-24")` parsea un `yyyy-mm-dd` como UTC (medianoche). En un huso negativo como
 *   UTC−3 eso es el 23 a las 21:00 locales, y se mostraría un día antes. Por eso la fecha se construye con
 *   `new Date(y, m - 1, d)`, que es local, y se formatea con los getters locales de `fmtDate`.
 */
export const formatIsoDay = (iso: string): string => {
  const match = ISO_DAY.exec(iso);
  if (!match) return iso;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(y, m - 1, d);
  // `new Date(2026, 1, 31)` rueda a marzo: un día que no existe no se disfraza de otro.
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return iso;
  return formatDayNumeric(date);
};
