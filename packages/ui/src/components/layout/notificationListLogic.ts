// Lógica pura de KapiNotificationList: días, lo que trajo «Cargar más» y sus textos.
import { formatDayLabel } from "../../hooks/dateFormat";

/** Los ítems de un día local; `date` es `null` en el grupo de los que no tienen fecha válida. */
export type NotificationDay<T> = { key: string; date: Date | null; items: T[] };

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Día local de una fecha. "2026-10-20" es ese día, no la medianoche UTC (que al oeste cae el día anterior). */
const localDay = (date: Date | string | undefined): Date | null => {
  if (date === undefined) return null;
  const only = typeof date === "string" ? DATE_ONLY.exec(date) : null;
  if (only) return new Date(Number(only[1]), Number(only[2]) - 1, Number(only[3]));
  const d = new Date(date);
  return Number.isFinite(d.getTime()) ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : null;
};

/** Agrupa por día local, en el orden en que aparece cada día y sin repetir ninguno. */
export const groupByDay = <T extends { date?: Date | string | undefined }>(
  items: readonly T[]
): NotificationDay<T>[] => {
  const days = new Map<string, NotificationDay<T>>();
  for (const item of items) {
    const date = localDay(item.date);
    const key = date ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` : "undated";
    const group = days.get(key);
    if (group) group.items.push(item);
    else days.set(key, { key, date, items: [item] });
  }
  return [...days.values()];
};

/** Título de un día («Hoy», «Ayer», «Miércoles», «12 de marzo»), con mayúscula inicial. */
export const dayHeading = (date: Date | null, now: Date, locale: string, undated: string): string => {
  const label = date ? formatDayLabel(date, now, locale) : undated;
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
};

/** Cuántos ids nuevos hay después del último conocido: lo que llegó solo arriba no lo trajo «Cargar más». */
export const countAppended = (known: ReadonlySet<string>, ids: readonly string[]): number =>
  ids.length - 1 - ids.findLastIndex((id) => known.has(id));

/** Aviso de lo que se cargó (`{n}` = cantidad). */
export const loadedMessage = (
  n: number,
  labels: { loadedOne: string; loadedMany: string; loadedNone: string }
): string =>
  (n === 0 ? labels.loadedNone : n === 1 ? labels.loadedOne : labels.loadedMany).replace("{n}", String(n));
