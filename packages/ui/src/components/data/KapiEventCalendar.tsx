import { useRef, useState, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { KapiSegmented, type KapiSegmentedItem } from "../inputs/KapiSegmented";
import { KapiPopover } from "../overlays/KapiPopover";
import { useKapiLocale, useKapiWeekStart, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiWeekday } from "../locale/localeLogic";
import { calendarNames, monthTitle, sameDay, weekdayOrder } from "../inputs/datePickerLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import {
  aDia,
  correrMes,
  diasConEventos,
  duracionEnDias,
  eventosDelDia,
  eventosDelMes,
  semanasDelMes,
  visiblesYResto,
  type KapiCalendarEvent
} from "./eventCalendarLogic";
import "./KapiEventCalendar.css";

export type { KapiCalendarEvent };

/** Qué se está mirando. */
export type KapiEventCalendarView = "month" | "list" | "year";

/** Textos propios del calendario de eventos. */
export type KapiEventCalendarLabels = {
  monthView: string;
  listView: string;
  yearView: string;
  view: string;
  prev: string;
  next: string;
  today: string;
  empty: string;
  /** Cartel de los que no entran en la celda; `{n}` se reemplaza. */
  more: string;
  /** Nombre accesible del popover de «+N»; `{date}` se reemplaza. */
  moreTitle: string;
  /** Cómo se lee un rango en la lista; `{from}` y `{to}` se reemplazan. */
  range: string;
};

export const DEFAULT_EVENT_CALENDAR_LABELS: KapiEventCalendarLabels = {
  monthView: "Mes",
  listView: "Lista",
  yearView: "Año",
  view: "Vista del calendario",
  prev: "Mes anterior",
  next: "Mes siguiente",
  today: "Hoy",
  empty: "No hay nada agendado este mes",
  more: "+{n} más",
  moreTitle: "Eventos del {date}",
  range: "del {from} al {to}"
};

export type KapiEventCalendarProps = Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> & {
  /** Lo que hay agendado. Un evento sin `end` dura un día; `end` es INCLUSIVO. */
  events: readonly KapiCalendarEvent[];
  /** Mes visible (cualquier día del mes sirve). Sin esto el componente lo maneja solo. */
  month?: Date | undefined;
  /** Pide cambiar de mes (flechas). Con `month` controlado, es el único modo de navegar. */
  onMonthChange?: ((month: Date) => void) | undefined;
  /** Vista visible, controlada. Con esto, `defaultView` se ignora. */
  view?: KapiEventCalendarView | undefined;
  /** Vista inicial cuando el componente maneja su propia vista. @default "month" */
  defaultView?: KapiEventCalendarView | undefined;
  /** Avisa el cambio de vista. Sirve para que una app recuerde en cuál la dejó cada persona. */
  onViewChange?: ((view: KapiEventCalendarView) => void) | undefined;
  /**
   * Cuántos eventos entran en una celda antes del cartel «+N». Por encima de 3 la fila del mes
   * crece tanto que el mes deja de verse de un vistazo, que es para lo que existe la vista de mes.
   * @default 2
   */
  maxPerDay?: number | undefined;
  /**
   * Click en un evento. SIN esto los eventos no son botones: un control que no hace nada igual
   * recibe foco y promete algo que no va a pasar.
   */
  onEventClick?: ((event: KapiCalendarEvent) => void) | undefined;
  /** Reemplaza textos propios (i18n). */
  labels?: KapiLabelsOverride<KapiEventCalendarLabels> | undefined;
  /**
   * Primer día de la semana (0 = domingo … 6 = sábado). Sin valor, el de `KapiLocaleProvider`
   * (`weekStartsOn` o el de su `locale`); sin provider, lunes.
   */
  weekStartsOn?: KapiWeekday | undefined;
  /** Va al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

const fechaCorta = (d: Date): string => `${d.getDate()}/${d.getMonth() + 1}`;

/**
 * Calendario de eventos: un mes con lo que pasa cada día, y una lista del mismo mes.
 *
 * NO es `KapiCalendar`, que sirve para elegir o mirar una fecha. Este dibuja lo que ocurre EN los
 * días: eventos de uno o varios días, con su color y su click.
 *
 * El color sale de la paleta de datos (`--kapi-series-1..8`, con `slot`), la misma que los
 * gráficos y con el mismo orden fijo. No es coherencia por coherencia: esa paleta tiene un gate
 * que verifica que los pares adyacentes se distingan bajo daltonismo, y «un color por tipo de
 * evento» es exactamente el caso que ese gate cubre. Un evento sin `slot` usa el primario.
 *
 * La vista de lista no es un extra: en un mes cargado, una celda con «+3 más» esconde más de lo
 * que muestra, y en celular la grilla de siete columnas deja de leerse. La lista es el mismo dato
 * en una forma que siempre entra, y es la que recorre un lector de pantalla.
 */
export const KapiEventCalendar = ({
  events,
  month,
  onMonthChange,
  view,
  defaultView = "month",
  onViewChange,
  maxPerDay = 2,
  onEventClick,
  labels,
  weekStartsOn: weekStartsOnProp,
  className,
  ref,
  ...rest
}: KapiEventCalendarProps) => {
  const text = useLabels("eventCalendar", DEFAULT_EVENT_CALENDAR_LABELS, labels);
  const nombres = calendarNames(useKapiLocale());
  const weekStartsOn = useKapiWeekStart(weekStartsOnProp);
  const encabezados = weekdayOrder(nombres.weekdays, weekStartsOn);
  const nombresDia = weekdayOrder(nombres.weekdayNames, weekStartsOn);

  const [mesInterno, setMesInterno] = useState<Date>(() => month ?? new Date());
  const mes = month ?? mesInterno;
  const irA = (d: Date) => {
    if (month === undefined) setMesInterno(d);
    onMonthChange?.(d);
  };

  const [vistaInterna, setVistaInterna] = useState<KapiEventCalendarView>(defaultView);
  const vista = view ?? vistaInterna;
  const cambiarVista = (v: KapiEventCalendarView) => {
    if (view === undefined) setVistaInterna(v);
    onViewChange?.(v);
  };

  // UN solo popover para todo el mes, anclado al «+N» que se haya tocado. `KapiPopover` se ancla
  // por `ref`, así que montar uno por celda significaría 42 popovers y 42 refs para que a lo sumo
  // uno esté abierto.
  const [masDe, setMasDe] = useState<Date | null>(null);
  const anclaRef = useRef<HTMLElement | null>(null);
  const hoy = new Date();

  const vistas: KapiSegmentedItem<KapiEventCalendarView>[] = [
    { id: "month", label: text.monthView },
    { id: "list", label: text.listView },
    { id: "year", label: text.yearView }
  ];

  const pinta = (e: KapiCalendarEvent) =>
    ({ "--kapi-evcal-color": `var(--kapi-series-${e.slot ?? 1})` }) as CSSProperties;

  const Evento = ({
    e,
    lista,
    sigue
  }: {
    e: KapiCalendarEvent;
    lista?: boolean | undefined;
    /** El evento viene de un día anterior y no es principio de semana: barra sin título. */
    sigue?: boolean | undefined;
  }) => {
    const dias = duracionEnDias(e);
    const contenido = (
      <>
        <span className="kapi-evcal__dot" aria-hidden="true" />
        <span className="kapi-evcal__ev-title">{e.title}</span>
        {lista && dias > 1 && (
          <span className="kapi-evcal__ev-range">
            {text.range.replace("{from}", fechaCorta(e.start)).replace("{to}", fechaCorta(e.end ?? e.start))}
          </span>
        )}
        {lista && e.detail && <span className="kapi-evcal__ev-detail">{e.detail}</span>}
      </>
    );
    // Sin `onEventClick` NO se dibuja un botón: un control que no hace nada igual recibe foco y
    // promete algo que no va a pasar.
    return onEventClick ? (
      <button
        type="button"
        className={joinClasses(
          "kapi-evcal__ev",
          lista && "kapi-evcal__ev--list",
          sigue && "kapi-evcal__ev--sigue"
        )}
        style={pinta(e)}
        onClick={() => onEventClick(e)}
        aria-label={sigue ? e.title : undefined}
      >
        {contenido}
      </button>
    ) : (
      <span className={joinClasses("kapi-evcal__ev", lista && "kapi-evcal__ev--list")} style={pinta(e)}>
        {contenido}
      </span>
    );
  };

  const delMes = eventosDelMes(events, mes);
  const densidad = diasConEventos(events, mes.getFullYear());

  return (
    <div {...rest} ref={ref} className={joinClasses("kapi-evcal", className)}>
      <div className="kapi-evcal__head">
        <div className="kapi-evcal__nav">
          <button
            type="button"
            className="kapi-btn kapi-btn--icon"
            onClick={() => irA(correrMes(mes, vista === "year" ? -12 : -1))}
            aria-label={text.prev}
          >
            <ChevronLeft className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="kapi-btn kapi-btn--icon"
            onClick={() => irA(correrMes(mes, vista === "year" ? 12 : 1))}
            aria-label={text.next}
          >
            <ChevronRight className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
          </button>
          {/* `aria-live`: al cambiar de mes con los botones, el único cambio es este título. Sin
              esto un lector de pantalla no se entera de que navegó. */}
          <h3 className="kapi-evcal__title" aria-live="polite">
            {vista === "year" ? String(mes.getFullYear()) : monthTitle(mes, nombres.months)}
          </h3>
        </div>
        <KapiSegmented items={vistas} value={vista} onChange={cambiarVista} aria-label={text.view} />
      </div>

      {vista === "month" ? (
        <div className="kapi-evcal__grid" role="table" aria-label={monthTitle(mes, nombres.months)}>
          <div className="kapi-evcal__row kapi-evcal__row--head" role="row">
            {encabezados.map((w, i) => (
              <div key={i} className="kapi-evcal__wd" role="columnheader">
                <abbr title={nombresDia[i]}>{w}</abbr>
              </div>
            ))}
          </div>
          {semanasDelMes(mes, weekStartsOn).map((semana) => (
            <div key={semana[0]!.date.toISOString()} className="kapi-evcal__row" role="row">
              {semana.map((celda) => {
                const delDia = eventosDelDia(events, celda.date);
                const { visibles, resto } = visiblesYResto(delDia, maxPerDay);
                const id = celda.date.toISOString();
                return (
                  <div
                    key={id}
                    role="cell"
                    className={joinClasses(
                      "kapi-evcal__day",
                      celda.out && "is-out",
                      sameDay(celda.date, hoy) && "is-today"
                    )}
                  >
                    <span className="kapi-evcal__daynum">{celda.day}</span>
                    {visibles.map((e) => (
                      <Evento
                        key={e.id}
                        e={e}
                        sigue={aDia(e.start) < aDia(celda.date) && celda.date.getDay() !== weekStartsOn}
                      />
                    ))}
                    {resto > 0 && (
                      <button
                        type="button"
                        className="kapi-evcal__more"
                        onClick={(ev) => {
                          anclaRef.current = ev.currentTarget;
                          setMasDe(celda.date);
                        }}
                      >
                        {text.more.replace("{n}", String(resto))}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : vista === "year" ? (
        <div className="kapi-evcal__year">
          {Array.from({ length: 12 }, (_, m) => {
            const mesDelAnio = new Date(mes.getFullYear(), m, 1);
            return (
              <div key={m} className="kapi-evcal__mini">
                {/* El título del mini-mes es un botón: ver el año sirve para encontrar DÓNDE
                    pasa algo, y de ahí uno quiere entrar. Sin esto hay que volver a las flechas
                    y contar meses. */}
                <button
                  type="button"
                  className="kapi-evcal__mini-title"
                  onClick={() => {
                    irA(mesDelAnio);
                    cambiarVista("month");
                  }}
                >
                  {nombres.months[m]}
                </button>
                <div className="kapi-evcal__mini-grid">
                  {semanasDelMes(mesDelAnio, weekStartsOn)
                    .flat()
                    .map((celda) => {
                      const marca = celda.out ? undefined : densidad.get(aDia(celda.date));
                      return (
                        <span
                          key={celda.date.toISOString()}
                          className={joinClasses(
                            "kapi-evcal__mini-day",
                            celda.out && "is-out",
                            marca && "has-events"
                          )}
                          style={
                            marca
                              ? ({
                                  "--kapi-evcal-color": `var(--kapi-series-${marca.slot})`
                                } as CSSProperties)
                              : undefined
                          }
                        >
                          {celda.out ? "" : celda.day}
                        </span>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      ) : delMes.length === 0 ? (
        <p className="kapi-evcal__empty kapi-muted">{text.empty}</p>
      ) : (
        <ul className="kapi-evcal__list">
          {delMes.map((e) => (
            <li key={e.id} className="kapi-evcal__li">
              <span className="kapi-evcal__li-date">{fechaCorta(e.start)}</span>
              <Evento e={e} lista />
            </li>
          ))}
        </ul>
      )}

      {masDe && (
        // `moreTitle` es el nombre accesible del popover (rol `dialog`): sin él, el lector anuncia
        // un diálogo sin nombre. El título visible repite el mismo texto.
        <KapiPopover
          open
          anchorRef={anclaRef}
          onClose={() => setMasDe(null)}
          aria-label={text.moreTitle.replace("{date}", fechaCorta(masDe))}
        >
          <div className="kapi-evcal__pop">
            <p className="kapi-evcal__pop-title">{text.moreTitle.replace("{date}", fechaCorta(masDe))}</p>
            {eventosDelDia(events, masDe).map((e) => (
              <Evento key={e.id} e={e} lista />
            ))}
          </div>
        </KapiPopover>
      )}
    </div>
  );
};
