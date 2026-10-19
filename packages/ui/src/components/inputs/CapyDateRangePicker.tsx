import { useEffect, useRef, useState, type Ref } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  buildDays,
  DEFAULT_CALENDAR_LABELS,
  monthTitle,
  sameDay,
  type CapyCalendarLabels
} from "./datePickerLogic";
import { withLabels } from "../labelsLogic";
import {
  EMPTY_RANGE,
  formatRange,
  isCompleteRange,
  maskRangeInput,
  parseRangeText,
  pickRangeDay,
  rangeDayState,
  sameRange,
  type CapyDateRange
} from "./dateRangeLogic";
import { useCapyField } from "./CapyField";
import { fieldControlProps } from "./fieldLogic";
import "./CapyDatePicker.css";

export type { CapyDateRange };

/** Textos del rango: los del calendario más la pista de qué punta se está eligiendo. */
export type CapyDateRangePickerLabels = CapyCalendarLabels & { pickStart: string; pickEnd: string };

export const DEFAULT_DATE_RANGE_LABELS: CapyDateRangePickerLabels = {
  ...DEFAULT_CALENDAR_LABELS,
  pickStart: "Elegí la fecha de inicio",
  pickEnd: "Elegí la fecha de fin"
};

export type CapyDateRangePickerProps = {
  /** Rango actual (`from`/`to`). Se re-sincroniza cada vez que cambia (componente controlado). */
  value?: CapyDateRange;
  /** Se llama con el rango completo (al elegir la segunda fecha o al tipear) o vacío al borrar. */
  onChange?: (value: CapyDateRange) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  "aria-label"?: string;
  /** Textos del calendario y de la pista. */
  labels?: Partial<CapyDateRangePickerLabels>;
  /** Ref al `<input>` de texto. */
  ref?: Ref<HTMLInputElement>;
};

const rangeKey = (r: CapyDateRange) => `${r.from?.getTime() ?? ""}-${r.to?.getTime() ?? ""}`;

/**
 * Rango de fechas propio (sin librería), con el mismo look que `CapyDatePicker`. En el calendario, el
 * primer click marca el inicio y el segundo el fin (en cualquier orden; el hover previsualiza). También
 * se puede tipear `dd/mm/aaaa – dd/mm/aaaa` (se parsea al salir del campo). Sólo emite rangos completos
 * o vacío: si se cierra con sólo el inicio elegido, vuelve al último rango.
 */
export const CapyDateRangePicker = ({
  value = EMPTY_RANGE,
  onChange,
  placeholder = "dd/mm/aaaa – dd/mm/aaaa",
  disabled = false,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  labels,
  ref
}: CapyDateRangePickerProps) => {
  const tx = withLabels(DEFAULT_DATE_RANGE_LABELS, labels);
  const field = useCapyField();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<CapyDateRange>(value);
  const [draft, setDraft] = useState<CapyDateRange>(value);
  const [hover, setHover] = useState<Date | null>(null);
  const [text, setText] = useState(() => formatRange(value));
  const [view, setView] = useState<Date>(() => value.from ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);

  // Sincroniza con `value` durante el render (mismo patrón que CapyDatePicker).
  const key = rangeKey(value);
  const [syncedKey, setSyncedKey] = useState(key);
  if (syncedKey !== key) {
    setSyncedKey(key);
    setSel(value);
    setDraft(value);
    setText(formatRange(value));
    if (value.from) setView(value.from);
  }

  const close = () => {
    setOpen(false);
    setDraft(sel);
    setHover(null);
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeRef.current();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const commit = (r: CapyDateRange) => {
    setSel(r);
    setDraft(r);
    setText(formatRange(r));
    onChange?.(r);
  };

  const onBlur = () => {
    const parsed = parseRangeText(text);
    if (parsed === null) {
      if (sel.from || sel.to) commit(EMPTY_RANGE);
      return;
    }
    if (parsed === undefined) {
      setText(formatRange(sel));
      return;
    }
    if (sameRange(parsed, sel)) setText(formatRange(parsed));
    else commit(parsed);
    if (parsed.from) setView(parsed.from);
  };

  const pickDay = (date: Date) => {
    const next = pickRangeDay(draft, date);
    setHover(null);
    if (isCompleteRange(next)) {
      commit(next);
      setOpen(false);
    } else setDraft(next);
  };

  const today = new Date();
  const cells = buildDays(view.getFullYear(), view.getMonth());
  const shiftMonth = (delta: number) => setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));
  const picking = !!draft.from && !draft.to;

  return (
    <div className={["capy-dp", "capy-dp--range", className].filter(Boolean).join(" ")} ref={rootRef}>
      <div className="capy-dp__field">
        <input
          ref={ref}
          {...fieldControlProps(field, { id })}
          name={name}
          className="capy-input capy-dp__input"
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          autoComplete="off"
          inputMode="numeric"
          onChange={(e) => setText(maskRangeInput(e.target.value))}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        />
        <button
          type="button"
          className="capy-dp__toggle"
          disabled={disabled}
          aria-label={tx.openPicker}
          aria-expanded={open}
          onClick={() => (open ? close() : setOpen(true))}
        >
          <Calendar size={16} strokeWidth={1.9} />
        </button>
      </div>

      {open && !disabled && (
        <div className="capy-dp__pop">
          <div className="capy-dp__cal">
            <div className="capy-dp__head">
              <button
                type="button"
                className="capy-dp__nav"
                aria-label={tx.prevMonth}
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={15} strokeWidth={2.2} />
              </button>
              <span className="capy-dp__title">{monthTitle(view, tx.months)}</span>
              <button
                type="button"
                className="capy-dp__nav"
                aria-label={tx.nextMonth}
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={15} strokeWidth={2.2} />
              </button>
            </div>
            <div className="capy-dp__grid" onMouseLeave={() => setHover(null)}>
              {tx.weekdays.map((w, i) => (
                <div key={i} className="capy-dp__wd">
                  {w}
                </div>
              ))}
              {cells.map((c) => {
                const state = rangeDayState(c.date, draft, picking ? hover : null);
                const edge = state === "start" || state === "end" || state === "single";
                return (
                  <button
                    key={c.date.getTime()}
                    type="button"
                    className={[
                      "capy-dp__day",
                      c.out && "capy-dp__day--out",
                      sameDay(c.date, today) && "capy-dp__day--today",
                      edge && "capy-dp__day--sel",
                      state && `capy-dp__day--${state}`
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={edge}
                    onMouseEnter={() => picking && setHover(c.date)}
                    onFocus={() => picking && setHover(c.date)}
                    onClick={() => pickDay(c.date)}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>
            <div className="capy-dp__foot">
              <button
                type="button"
                className="capy-dp__link"
                onClick={() => {
                  commit(EMPTY_RANGE);
                  setOpen(false);
                }}
              >
                {tx.clear}
              </button>
              <span className="capy-dp__hint" aria-live="polite">
                {picking ? tx.pickEnd : tx.pickStart}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CapyDateRangePicker;
