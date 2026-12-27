import { formDateValue, type KapiDatePickerMode } from "./datePickerLogic";
import type { KapiDateRange } from "./dateRangeLogic";

/** Un rango con las puntas en texto `yyyy-mm-dd`. Una punta abierta es `""`. */
export type KapiIsoDateRange = { from: string; to: string };

const DAY = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/;
const TIME = /(?:^|[T ])(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?/;
const ZONE = /[T ].*(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Texto ISO de una API (`yyyy-mm-dd`, `hh:mm`, `yyyy-mm-ddThh:mm`, con o sin segundos) a `Date` LOCAL;
 * `null` si está vacío o no es una fecha que exista.
 *
 * El día se lee de lo escrito, no con `new Date("2026-07-31")`, que es medianoche UTC y al oeste de
 * Greenwich cae el día anterior. Con `mode="datetime"` un texto con zona (`…Z`, `…-03:00`) es un instante
 * y se pasa a la hora local. Una hora sola usa el 1/1/2000.
 */
export const parseIsoDate = (
  text: string | null | undefined,
  mode: KapiDatePickerMode = "date"
): Date | null => {
  const raw = text?.trim();
  if (!raw) return null;
  const time = TIME.exec(raw);
  const hours = Number(time?.[1] ?? 0);
  const minutes = Number(time?.[2] ?? 0);
  if (hours > 23 || minutes > 59) return null;
  if (mode === "time") return time ? new Date(2000, 0, 1, hours, minutes) : null;
  const day = DAY.exec(raw);
  if (!day) return null;
  if (mode === "datetime" && ZONE.test(raw)) {
    const instant = new Date(raw.replace(" ", "T"));
    if (Number.isNaN(instant.getTime())) return null;
    // El campo llega hasta los minutos: con segundos, salir sin tocar nada contaría como un cambio.
    instant.setSeconds(0, 0);
    return instant;
  }
  const [year, month, date] = [Number(day[1]), Number(day[2]) - 1, Number(day[3])];
  const out = new Date(2000, 0, 1);
  // `setFullYear` y no el constructor, que lee los años 0 a 99 como 1900 a 1999.
  out.setFullYear(year, month, date);
  if (out.getMonth() !== month || out.getDate() !== date) return null;
  if (mode === "datetime") out.setHours(hours, minutes);
  return out;
};

/**
 * `Date` a texto ISO en hora local, sin zona: `yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode`,
 * como un input nativo. `""` sin fecha.
 */
export const formatIsoDate = (date: Date | null | undefined, mode: KapiDatePickerMode = "date"): string =>
  date && !Number.isNaN(date.getTime()) ? formDateValue(date, mode) : "";

export const parseIsoRange = (
  from: string | null | undefined,
  to: string | null | undefined
): KapiDateRange => ({
  from: parseIsoDate(from),
  to: parseIsoDate(to)
});

export const formatIsoRange = (range: KapiDateRange): KapiIsoDateRange => ({
  from: formatIsoDate(range.from),
  to: formatIsoDate(range.to)
});
