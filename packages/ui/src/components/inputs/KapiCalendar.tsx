import { useState, type HTMLAttributes, type Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { KapiCalendarGrid } from "./KapiCalendarGrid";
import { localizedCalendarLabels, monthTitle, sameDay, type KapiCalendarLabels } from "./datePickerLogic";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import "./KapiDatePicker.css";

type OwnProps = {
  /** Día elegido (controlado). `null` = sin elegir. */
  value?: Date | null;
  /** Día elegido inicial, sin controlar. @default null */
  defaultValue?: Date | null;
  /** Avisa el día elegido. */
  onChange?: ((date: Date) => void) | undefined;
  /** Mes visible, cualquier día del mes (controlado). */
  month?: Date;
  /** Mes visible inicial, sin controlar. @default el mes del valor, o el actual */
  defaultMonth?: Date;
  /** Avisa el cambio de mes visible (flechas de la cabecera o teclado fuera del mes). */
  onMonthChange?: ((month: Date) => void) | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiCalendarLabels> | undefined;
  /** Ref al contenedor del calendario. */
  ref?: Ref<HTMLDivElement>;
};

export type KapiCalendarProps = Omit<HTMLAttributes<HTMLDivElement>, keyof OwnProps> & OwnProps;

/**
 * Calendario de un mes, siempre visible. Es el mismo motor que usa `KapiDatePicker` en su popup
 * (`KapiCalendarGrid`: `role="grid"`, roving tabindex, flechas, Home/End, PageUp/PageDown), pero
 * suelto: sirve para una agenda o una vista de mes, donde no hay campo que abrir.
 *
 * Si lo que necesitás es elegir una fecha dentro de un formulario, usá `KapiDatePicker`.
 *
 * Las clases del chrome son `kapi-dp__*` porque son las del calendario compartido: la grilla ya
 * emite las de los días, así que renombrarlas es un trabajo aparte sobre los tres componentes.
 * Para estilar desde afuera está `.kapi-cal` en la raíz.
 */
export const KapiCalendar = ({
  value,
  defaultValue = null,
  onChange,
  month,
  defaultMonth,
  onMonthChange,
  labels,
  className,
  ref,
  ...rest
}: KapiCalendarProps) => {
  const locale = useKapiLocale();
  const tx = useLabels("calendar", localizedCalendarLabels(locale), labels);

  const [innerValue, setInnerValue] = useState<Date | null>(defaultValue);
  const selected = value !== undefined ? value : innerValue;

  const [innerMonth, setInnerMonth] = useState<Date>(() => defaultMonth ?? selected ?? new Date());
  const view = month ?? innerMonth;

  const goToMonth = (next: Date) => {
    if (month === undefined) setInnerMonth(next);
    onMonthChange?.(next);
  };
  const shiftMonth = (delta: number) => goToMonth(new Date(view.getFullYear(), view.getMonth() + delta, 1));

  const pick = (date: Date) => {
    if (value === undefined) setInnerValue(date);
    onChange?.(date);
  };

  return (
    <div {...rest} ref={ref} className={joinClasses("kapi-cal", "kapi-dp__cal", className)}>
      <div className="kapi-dp__head">
        <button
          type="button"
          className="kapi-dp__nav"
          aria-label={tx.prevMonth}
          onClick={() => shiftMonth(-1)}
        >
          <ChevronLeft size={15} strokeWidth={2.2} />
        </button>
        <span className="kapi-dp__title">{monthTitle(view, tx.months)}</span>
        <button
          type="button"
          className="kapi-dp__nav"
          aria-label={tx.nextMonth}
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight size={15} strokeWidth={2.2} />
        </button>
      </div>
      <KapiCalendarGrid
        view={view}
        onViewChange={goToMonth}
        labels={tx}
        focusTarget={selected}
        isSelected={(d) => sameDay(d, selected)}
        dayClassName={(d) => sameDay(d, selected) && "kapi-dp__day--sel"}
        onPick={pick}
      />
    </div>
  );
};
