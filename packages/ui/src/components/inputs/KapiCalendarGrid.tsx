import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  buildDays,
  calendarDayLabel,
  calendarRows,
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
import { slot, type SlotParts, type SlotTable } from "../slotsLogic";
import "./KapiDatePicker.css";

/** Las cuatro partes que dibuja la grilla; cada componente que la usa las declara en su propia tabla. */
export type KapiCalendarGridPart = "grid" | "row" | "weekday" | "day";

/** La tabla de slots del componente que embebe la grilla (`calendar`, `datePicker` o `dateRangePicker`). */
export type KapiCalendarGridSlots = SlotTable<
  string,
  SlotParts & Record<KapiCalendarGridPart, string | null>
>;

export type KapiCalendarGridProps = {
  /** Tabla de slots del componente dueño: el `data-slot` de cada parte dice quién la dibujó. */
  slots: KapiCalendarGridSlots;
  /** `classNames` del componente dueño (sólo lee las partes de la grilla). */
  classNames?: { readonly [K in KapiCalendarGridPart]?: string | undefined } | undefined;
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
};

/**
 * Grilla de días compartida por `KapiDatePicker` y `KapiDateRangePicker` (patrón WAI-ARIA date picker
 * dialog): `role="grid"` nombrada por el mes, filas por semana, encabezados con el nombre completo del
 * día y cada día como `gridcell` con la fecha completa, `aria-selected` y `aria-current="date"` en hoy.
 * Roving tabindex + flechas, Home/End, PageUp/PageDown (Shift: año); Enter/Espacio eligen (botón nativo).
 * La semana arranca en `weekStartsOn` (encabezados, filas y Home/End); en RTL las flechas
 * horizontales se espejan (ArrowLeft avanza un día).
 */
export const KapiCalendarGrid = ({
  slots,
  classNames,
  view,
  onViewChange,
  labels,
  focusTarget,
  focusRequest = 0,
  isSelected,
  dayClassName,
  onPick,
  onDayHover,
  weekStartsOn: weekStartsOnProp
}: KapiCalendarGridProps) => {
  const weekStartsOn = useKapiWeekStart(weekStartsOnProp);
  // Nombre accesible de cada día: `Intl` con un locale no castellano; molde con `labels` si no.
  const locale = useKapiLocale();
  const today = new Date();
  const gridRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Date | null>(null);
  const focusPending = useRef(false);

  // Día tabulable: el activo si está en el mes visible; si no, el elegido, hoy o el 1° del mes.
  const tabbable =
    [active, focusTarget, today].find((d): d is Date => !!d && sameMonth(d, view)) ??
    new Date(view.getFullYear(), view.getMonth(), 1);

  useEffect(() => {
    if (focusRequest > 0) focusPending.current = true;
  }, [focusRequest]);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    gridRef.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = moveCalendarFocus(tabbable, { key: logicalKeyOf(e), shiftKey: e.shiftKey }, weekStartsOn);
    if (!next) return;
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
      {...slot(slots, "grid", classNames)}
      role="grid"
      aria-label={monthTitle(view, labels.months)}
      onKeyDown={onKeyDown}
      onMouseLeave={onDayHover ? () => onDayHover(null) : undefined}
    >
      <div role="row" {...slot(slots, "row", classNames)}>
        {weekdays.map((w, i) => (
          <div
            key={i}
            role="columnheader"
            {...slot(slots, "weekday", classNames)}
            aria-label={weekdayNames[i]}
          >
            {w}
          </div>
        ))}
      </div>
      {rows.map((week) => (
        <div key={week[0]!.date.getTime()} role="row" {...slot(slots, "row", classNames)}>
          {week.map((c) => (
            <button
              key={c.date.getTime()}
              type="button"
              role="gridcell"
              tabIndex={sameDay(c.date, tabbable) ? 0 : -1}
              aria-label={calendarDayLabel(c.date, labels, locale)}
              aria-selected={isSelected(c.date)}
              aria-current={sameDay(c.date, today) ? "date" : undefined}
              {...slot(
                slots,
                "day",
                classNames,
                c.out && "kapi-dp__day--out",
                sameDay(c.date, today) && "kapi-dp__day--today",
                dayClassName?.(c.date)
              )}
              onMouseEnter={onDayHover ? () => onDayHover(c.date) : undefined}
              onFocus={() => {
                setActive(c.date);
                onDayHover?.(c.date);
              }}
              onClick={() => onPick(c.date)}
            >
              {c.day}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
};
