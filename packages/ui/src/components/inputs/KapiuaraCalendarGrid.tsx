import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  buildDays,
  calendarDayLabel,
  calendarRows,
  monthTitle,
  moveCalendarFocus,
  sameDay,
  sameMonth,
  type KapiuaraCalendarLabels
} from "./datePickerLogic";
import { useKapiuaraLocale } from "../locale/KapiuaraLocaleProvider";

export type KapiuaraCalendarGridProps = {
  /** Mes visible (cualquier día del mes). */
  view: Date;
  /** Pide cambiar el mes visible (al navegar con teclado fuera de sus bordes). */
  onViewChange: (view: Date) => void;
  labels: KapiuaraCalendarLabels;
  /** Día que recibe el foco al entrar (el elegido); si no hay o no está en el mes, hoy o el 1°. */
  focusTarget?: Date | null;
  /**
   * Pedido de foco a la grilla: cada valor nuevo > 0 enfoca el día activo (apertura con el botón o
   * con Flecha abajo desde el campo). 0 = no enfocar (apertura por foco en el campo).
   */
  focusRequest?: number;
  /** `aria-selected` de cada día. */
  isSelected: (date: Date) => boolean;
  /** Clases extra de cada día (selección, tramo del rango…). */
  dayClassName?: (date: Date) => string | false | null | undefined;
  onPick: (date: Date) => void;
  /** Hover/foco sobre un día (`null` al salir de la grilla): previsualización del rango. */
  onDayHover?: (date: Date | null) => void;
};

/**
 * Grilla de días compartida por `KapiuaraDatePicker` y `KapiuaraDateRangePicker` (patrón WAI-ARIA date picker
 * dialog): `role="grid"` nombrada por el mes, filas por semana, encabezados con el nombre completo del
 * día y cada día como `gridcell` con la fecha completa, `aria-selected` y `aria-current="date"` en hoy.
 * Roving tabindex + flechas, Home/End, PageUp/PageDown (Shift: año); Enter/Espacio eligen (botón nativo).
 */
export const KapiuaraCalendarGrid = ({
  view,
  onViewChange,
  labels,
  focusTarget,
  focusRequest = 0,
  isSelected,
  dayClassName,
  onPick,
  onDayHover
}: KapiuaraCalendarGridProps) => {
  // Nombre accesible de cada día: `Intl` con un locale no castellano; molde con `labels` si no.
  const locale = useKapiuaraLocale();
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
    const next = moveCalendarFocus(tabbable, e);
    if (!next) return;
    e.preventDefault();
    setActive(next);
    if (!sameMonth(next, view)) onViewChange(new Date(next.getFullYear(), next.getMonth(), 1));
    focusPending.current = true;
  };

  const rows = calendarRows(buildDays(view.getFullYear(), view.getMonth()));

  return (
    <div
      ref={gridRef}
      className="kapiuara-dp__grid"
      role="grid"
      aria-label={monthTitle(view, labels.months)}
      onKeyDown={onKeyDown}
      onMouseLeave={onDayHover ? () => onDayHover(null) : undefined}
    >
      <div role="row" className="kapiuara-dp__row">
        {labels.weekdays.map((w, i) => (
          <div key={i} role="columnheader" className="kapiuara-dp__wd" aria-label={labels.weekdayNames[i]}>
            {w}
          </div>
        ))}
      </div>
      {rows.map((week) => (
        <div key={week[0]!.date.getTime()} role="row" className="kapiuara-dp__row">
          {week.map((c) => (
            <button
              key={c.date.getTime()}
              type="button"
              role="gridcell"
              tabIndex={sameDay(c.date, tabbable) ? 0 : -1}
              aria-label={calendarDayLabel(c.date, labels, locale)}
              aria-selected={isSelected(c.date)}
              aria-current={sameDay(c.date, today) ? "date" : undefined}
              className={[
                "kapiuara-dp__day",
                c.out && "kapiuara-dp__day--out",
                sameDay(c.date, today) && "kapiuara-dp__day--today",
                dayClassName?.(c.date)
              ]
                .filter(Boolean)
                .join(" ")}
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
