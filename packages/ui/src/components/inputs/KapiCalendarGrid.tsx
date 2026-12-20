import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  buildDays,
  calendarDayLabel,
  calendarRows,
  clampDayToBounds,
  dayInBounds,
  monthTitle,
  moveCalendarFocus,
  sameDay,
  sameMonth,
  weekdayOrder,
  type KapiCalendarLabels
} from "./datePickerLogic";
import { useKapiLocale, useKapiWeekStart } from "../locale/KapiLocaleProvider";
import type { KapiWeekday } from "../locale/localeLogic";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { mergeClasses, type KapiSlotAttrs } from "../slotsLogic";
import "./KapiDatePicker.css";

/**
 * Partes del calendario que le presta el componente público dueño, ya resueltas con `slot()`.
 *
 * Es OBLIGATORIO y no tiene default a propósito: esta grilla es interna y la comparten tres dueños
 * públicos (`KapiCalendar`, `KapiDatePicker` y `KapiDateRangePicker`), cada uno con su propia tabla
 * sobre las mismas clases `kapi-dp__*`. Si el `data-slot` saliera de acá, los tres dirían lo mismo y
 * el consumidor no sabría qué componente dibujó el día; con un default, un dueño nuevo perdería
 * `classNames` en silencio. Sin default, el compilador le reclama el enhebrado. Mismo patrón que
 * `CtxSlidingListSlots` y `KapiCellSlots`.
 */
export type KapiCalendarGridSlots = {
  /** La grilla entera (`role="grid"`). */
  grid: KapiSlotAttrs;
  /** Cada encabezado de día de la semana (`role="columnheader"`). */
  weekday: KapiSlotAttrs;
  /** Cada día (`role="gridcell"`); la grilla le suma sus modificadores y `dayClassName`. */
  day: KapiSlotAttrs;
};

export type KapiCalendarGridProps = {
  /** Mes visible (cualquier día del mes). */
  view: Date;
  /** Pide cambiar el mes visible (al navegar con teclado fuera de sus bordes). */
  onViewChange: (view: Date) => void;
  labels: KapiCalendarLabels;
  /** Día que recibe el foco al entrar (el elegido); si no hay o no está en el mes, hoy o el 1°. */
  focusTarget?: Date | null | undefined;
  /**
   * Pedido de foco a la grilla: cada valor nuevo > 0 enfoca el día activo (apertura con el botón o
   * con Flecha abajo desde el campo). 0 = no enfocar (apertura por foco en el campo).
   */
  focusRequest?: number | undefined;
  /** `aria-selected` de cada día. */
  isSelected: (date: Date) => boolean;
  /** Clases extra de cada día (selección, tramo del rango…). */
  dayClassName?: ((date: Date) => string | false | null | undefined) | undefined;
  onPick: (date: Date) => void;
  /** Hover/foco sobre un día (`null` al salir de la grilla): previsualización del rango. */
  onDayHover?: ((date: Date | null) => void) | undefined;
  /** Primer día de la semana (0 = domingo … 6 = sábado); sin valor, el del provider o lunes. */
  weekStartsOn?: KapiWeekday | undefined;
  /** Primer día elegible (por día); los anteriores se dibujan deshabilitados. */
  min?: Date | undefined;
  /** Último día elegible (por día); los posteriores se dibujan deshabilitados. */
  max?: Date | undefined;
  /** Partes del componente público dueño de la grilla, ya resueltas. */
  slots: KapiCalendarGridSlots;
};

/**
 * Grilla de días compartida por `KapiDatePicker` y `KapiDateRangePicker` (patrón WAI-ARIA date picker
 * dialog): `role="grid"` nombrada por el mes, filas por semana, encabezados con el nombre completo del
 * día y cada día como `gridcell` con la fecha completa, `aria-selected` y `aria-current="date"` en hoy.
 * Roving tabindex + flechas, Home/End, PageUp/PageDown (Shift: año); Enter/Espacio eligen (botón nativo).
 * La semana arranca en `weekStartsOn` (encabezados, filas y Home/End); en RTL las flechas
 * horizontales se espejan (ArrowLeft avanza un día).
 * Con `min`/`max`, los días fuera de rango llevan `aria-disabled="true"` (siguen siendo enfocables,
 * como pide el patrón, pero el click, Enter y Espacio no los eligen) y el teclado frena en las puntas.
 */
export const KapiCalendarGrid = ({
  view,
  onViewChange,
  labels,
  focusTarget,
  focusRequest = 0,
  isSelected,
  dayClassName,
  onPick,
  onDayHover,
  weekStartsOn: weekStartsOnProp,
  min,
  max,
  slots
}: KapiCalendarGridProps) => {
  const weekStartsOn = useKapiWeekStart(weekStartsOnProp);
  // Nombre accesible de cada día: `Intl` con un locale no castellano; molde con `labels` si no.
  const locale = useKapiLocale();
  const today = new Date();
  const gridRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Date | null>(null);
  const focusPending = useRef(false);

  const enabled = (d: Date) => dayInBounds(d, min, max);
  // Día tabulable: el activo si está en el mes visible; si no, el elegido u hoy (si son elegibles),
  // o el 1° del mes recortado al rango (si sigue en el mes), o el 1°.
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const firstEnabled = clampDayToBounds(first, min, max);
  const tabbable =
    [active, focusTarget, today].find(
      (d, i): d is Date => !!d && sameMonth(d, view) && (i === 0 || enabled(d))
    ) ?? (sameMonth(firstEnabled, view) ? firstEnabled : first);

  useEffect(() => {
    if (focusRequest > 0) focusPending.current = true;
  }, [focusRequest]);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    gridRef.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moved = moveCalendarFocus(tabbable, { key: logicalKeyOf(e), shiftKey: e.shiftKey }, weekStartsOn);
    if (!moved) return;
    // Con `min`/`max` el teclado no sale del rango: frena en la punta.
    const next = clampDayToBounds(moved, min, max);
    e.preventDefault();
    setActive(next);
    if (!sameMonth(next, view)) onViewChange(new Date(next.getFullYear(), next.getMonth(), 1));
    focusPending.current = true;
  };

  const rows = calendarRows(buildDays(view.getFullYear(), view.getMonth(), weekStartsOn));
  const weekdays = weekdayOrder(labels.weekdays, weekStartsOn);
  const weekdayNames = weekdayOrder(labels.weekdayNames, weekStartsOn);

  return (
    <div
      ref={gridRef}
      {...slots.grid}
      role="grid"
      aria-label={monthTitle(view, labels.months)}
      onKeyDown={onKeyDown}
      onMouseLeave={onDayHover ? () => onDayHover(null) : undefined}
    >
      <div role="row" className="kapi-dp__row">
        {weekdays.map((w, i) => (
          <div key={i} role="columnheader" {...slots.weekday} aria-label={weekdayNames[i]}>
            {w}
          </div>
        ))}
      </div>
      {rows.map((week) => (
        <div key={week[0]!.date.getTime()} role="row" className="kapi-dp__row">
          {week.map((c) => {
            const off = !enabled(c.date);
            return (
              <button
                key={c.date.getTime()}
                type="button"
                role="gridcell"
                tabIndex={sameDay(c.date, tabbable) ? 0 : -1}
                aria-label={calendarDayLabel(c.date, labels, locale)}
                aria-selected={isSelected(c.date)}
                aria-current={sameDay(c.date, today) ? "date" : undefined}
                aria-disabled={off ? "true" : undefined}
                {...slots.day}
                className={mergeClasses(
                  slots.day.className,
                  c.out && "kapi-dp__day--out",
                  sameDay(c.date, today) && "kapi-dp__day--today",
                  dayClassName?.(c.date)
                )}
                onMouseEnter={onDayHover && !off ? () => onDayHover(c.date) : undefined}
                onFocus={() => {
                  setActive(c.date);
                  if (!off) onDayHover?.(c.date);
                }}
                onClick={off ? undefined : () => onPick(c.date)}
              >
                {c.day}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};
