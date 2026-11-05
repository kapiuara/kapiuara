import { buildDays, type CalendarCell } from "../inputs/datePickerLogic";
import { DEFAULT_WEEK_START, type KapiWeekday } from "../locale/localeLogic";

/**
 * Un evento del calendario. `fin` es INCLUSIVO: el último día que el evento ocupa.
 *
 * Esa decisión no es cosmética. La convención de la mayoría de las librerías de calendario es que
 * el fin sea EXCLUSIVO, y el precio se paga en cada llamador: el código que motivó este componente
 * hacía `end.setDate(end.getDate() + 1)` y después `setUTCHours(23, 59, 59, 999)` sobre las dos
 * puntas para que los días se pintaran bien, con un comentario en mayúsculas explicando el ritual.
 * Un evento que «va del 3 al 5» ocupa el 3, el 4 y el 5; pedir que el llamador escriba 6 es
 * trasladarle un detalle de implementación.
 */
export type KapiCalendarEvent = {
  id: string;
  title: string;
  /** Primer día que ocupa. La hora se ignora: este calendario es de días completos. */
  start: Date;
  /** Último día que ocupa, inclusive. Si falta, dura un día. */
  end?: Date | undefined;
  /** Slot de la paleta de datos (1..8). Mismo orden fijo que los gráficos. */
  slot?: number | undefined;
  /** Texto secundario: se muestra en la vista de lista y en el popover de «+N». */
  detail?: string | undefined;
};

/** Medianoche local. Comparar fechas con hora adentro es la fuente de los errores de un día. */
export const aDia = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** ¿El evento ocupa ese día? Compara por día, no por instante. */
export const ocupaElDia = (evento: KapiCalendarEvent, dia: Date): boolean => {
  const d = aDia(dia);
  const desde = aDia(evento.start);
  const hasta = aDia(evento.end ?? evento.start);
  // Un rango invertido (fin antes que inicio) es un dato malo, no una excepción: se trata como
  // un evento de un día en vez de desaparecer sin avisar.
  return hasta < desde ? d === desde : d >= desde && d <= hasta;
};

/** Cuántos días ocupa (mínimo 1). */
export const duracionEnDias = (evento: KapiCalendarEvent): number => {
  const desde = aDia(evento.start);
  const hasta = aDia(evento.end ?? evento.start);
  if (hasta < desde) return 1;
  return Math.round((hasta - desde) / 86400000) + 1;
};

/**
 * Los eventos de un día, ordenados para que la grilla no salte.
 *
 * Primero los más largos y después por fecha de inicio: así un evento de varios días mantiene la
 * misma altura en todas las celdas que cruza, en vez de aparecer arriba un día y abajo el
 * siguiente. El desempate por título hace el orden determinista, que es lo que permite
 * fotografiarlo en una baseline.
 */
export const eventosDelDia = (eventos: readonly KapiCalendarEvent[], dia: Date): KapiCalendarEvent[] =>
  eventos
    .filter((e) => ocupaElDia(e, dia))
    .sort(
      (a, b) =>
        duracionEnDias(b) - duracionEnDias(a) ||
        aDia(a.start) - aDia(b.start) ||
        a.title.localeCompare(b.title)
    );

/**
 * Lo que entra en la celda y cuántos quedan afuera.
 *
 * Con `max` eventos y uno más que no entra, se muestran `max - 1` y el cartel dice «+2»: mostrar
 * `max` y decir «+1» obliga a abrir el popover para ver UN evento que podría haber entrado. El
 * cartel ocupa el mismo lugar que una fila de evento.
 */
export const visiblesYResto = (
  eventos: readonly KapiCalendarEvent[],
  max: number
): { visibles: KapiCalendarEvent[]; resto: number } => {
  if (max <= 0) return { visibles: [], resto: eventos.length };
  if (eventos.length <= max) return { visibles: [...eventos], resto: 0 };
  return { visibles: eventos.slice(0, max - 1), resto: eventos.length - (max - 1) };
};

/**
 * Las 6 semanas del mes, sin los días de los meses vecinos marcados aparte. La semana arranca en
 * `weekStartsOn` (0 = domingo … 6 = sábado; lunes por omisión).
 */
export const semanasDelMes = (
  view: Date,
  weekStartsOn: KapiWeekday = DEFAULT_WEEK_START
): CalendarCell[][] => {
  const celdas = buildDays(view.getFullYear(), view.getMonth(), weekStartsOn);
  const semanas: CalendarCell[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
};

/** Los eventos que tocan el mes visible, ordenados por inicio: es la vista de lista. */
export const eventosDelMes = (eventos: readonly KapiCalendarEvent[], view: Date): KapiCalendarEvent[] => {
  const primero = aDia(new Date(view.getFullYear(), view.getMonth(), 1));
  const ultimo = aDia(new Date(view.getFullYear(), view.getMonth() + 1, 0));
  return eventos
    .filter((e) => {
      const desde = aDia(e.start);
      const hasta = Math.max(desde, aDia(e.end ?? e.start));
      return hasta >= primero && desde <= ultimo;
    })
    .sort((a, b) => aDia(a.start) - aDia(b.start) || a.title.localeCompare(b.title));
};

/** Mes anterior o siguiente, sin arrastrar el día (el 31 no puede saltar a marzo). */
export const correrMes = (view: Date, delta: number): Date =>
  new Date(view.getFullYear(), view.getMonth() + delta, 1);

/**
 * Qué días del año tienen algo, para la vista de año.
 *
 * Devuelve un mapa de día (medianoche local, en milisegundos) a la cantidad y al slot del primer
 * evento —el más largo, por el orden de `eventosDelDia`—. El slot sirve para pintar el punto con
 * el color del tipo, que es lo que permite leer el año de un vistazo en vez de contar puntos
 * grises.
 *
 * Recorre los eventos y no los días: un año son 365 iteraciones por evento si se hace al revés,
 * y la mayoría de los eventos duran uno o dos días.
 */
export const diasConEventos = (
  eventos: readonly KapiCalendarEvent[],
  year: number
): Map<number, { total: number; slot: number }> => {
  const mapa = new Map<number, { total: number; slot: number }>();
  for (const e of eventos) {
    const desde = aDia(e.start);
    const hasta = Math.max(desde, aDia(e.end ?? e.start));
    for (let t = desde; t <= hasta; t += 86400000) {
      const d = new Date(t);
      if (d.getFullYear() !== year) continue;
      // La clave se recalcula desde la fecha y no se usa `t` directamente: sumar 24h cruza mal
      // los cambios de horario de verano, y ahí el día quedaría corrido una hora.
      const clave = aDia(d);
      const previo = mapa.get(clave);
      mapa.set(clave, {
        total: (previo?.total ?? 0) + 1,
        slot: previo?.slot ?? e.slot ?? 1
      });
    }
  }
  return mapa;
};
