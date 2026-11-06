import type { KapiWeekday } from "../locale/localeLogic";
import { type HTMLAttributes, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { KapiCalendarGrid } from "./KapiCalendarGrid";
import { localizedCalendarLabels, monthTitle, sameDay, type KapiCalendarLabels } from "./datePickerLogic";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import "./KapiDatePicker.css";

type OwnProps = {
  /** Día elegido (controlado). `null` = sin elegir. */
  value?: Date | null | undefined;
  /** Día elegido inicial, sin controlar. @default null */
  defaultValue?: Date | null | undefined;
  /** Avisa el día elegido. */
  onChange?: ((date: Date) => void) | undefined;
  /** Mes visible, cualquier día del mes (controlado). */
  month?: Date | undefined;
  /** Mes visible inicial, sin controlar. @default el mes del valor, o el actual */
  defaultMonth?: Date | undefined;
  /** Avisa el cambio de mes visible (flechas de la cabecera o teclado fuera del mes). */
  onMonthChange?: ((month: Date) => void) | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiCalendarLabels> | undefined;
  /**
   * Primer día de la semana (0 = domingo … 6 = sábado). Sin valor, el de `KapiLocaleProvider`
   * (`weekStartsOn` o el de su `locale`); sin provider, lunes.
   */
  weekStartsOn?: KapiWeekday | undefined;
  /** Ref al contenedor del calendario. */
  ref?: Ref<HTMLDivElement> | undefined;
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
  weekStartsOn,
  className,
  ref,
  ...rest
}: KapiCalendarProps) => {
  const locale = useKapiLocale();
  const tx = useLabels("calendar", localizedCalendarLabels(locale), labels);

  const [selected, pick] = useControllableState<Date | null, Date>(value, defaultValue, onChange);
  const [view, goToMonth] = useControllableState<Date>(
    month,
    () => defaultMonth ?? selected ?? new Date(),
    onMonthChange
  );

  const shiftMonth = (delta: number) => goToMonth(new Date(view.getFullYear(), view.getMonth() + delta, 1));

  return (
    <div {...rest} ref={ref} className={joinClasses("kapi-cal", "kapi-dp__cal", className)}>
      <div className="kapi-dp__head">
        <button
          type="button"
          className="kapi-dp__nav"
          aria-label={tx.prevMonth}
          onClick={() => shiftMonth(-1)}
        >
          <ChevronLeft className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
        </button>
        <span className="kapi-dp__title">{monthTitle(view, tx.months)}</span>
        <button
          type="button"
          className="kapi-dp__nav"
          aria-label={tx.nextMonth}
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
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
        weekStartsOn={weekStartsOn}
      />
    </div>
  );
};
