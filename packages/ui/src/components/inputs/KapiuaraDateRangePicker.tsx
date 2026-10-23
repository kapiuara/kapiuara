import { useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type Ref } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DEFAULT_CALENDAR_LABELS,
  calendarNames,
  formDateValue,
  monthTitle,
  type KapiuaraCalendarLabels
} from "./datePickerLogic";
import { useKapiuaraLocale, useLabels } from "../locale/KapiuaraLocaleProvider";
import {
  EMPTY_RANGE,
  formatRange,
  isCompleteRange,
  maskRangeInput,
  parseRangeText,
  pickRangeDay,
  rangeDayState,
  sameRange,
  type KapiuaraDateRange
} from "./dateRangeLogic";
import { useKapiuaraField } from "./KapiuaraField";
import { assignRef, fieldControlProps, focusLeaves } from "./fieldLogic";
import { KapiuaraCalendarGrid } from "./KapiuaraCalendarGrid";
import { useCalendarFocus } from "./useCalendarFocus";
import { useDatePopSide } from "./useDatePopSide";
import "./KapiuaraDatePicker.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type { KapiuaraDateRange };

/** Textos del rango: los del calendario más la pista de qué punta se está eligiendo. */
export type KapiuaraDateRangePickerLabels = KapiuaraCalendarLabels & { pickStart: string; pickEnd: string };

export const DEFAULT_DATE_RANGE_LABELS: KapiuaraDateRangePickerLabels = {
  ...DEFAULT_CALENDAR_LABELS,
  pickStart: "Elige la fecha de inicio",
  pickEnd: "Elige la fecha de fin"
};

export type KapiuaraDateRangePickerProps = {
  /** Rango actual (`from`/`to`). Se re-sincroniza cada vez que cambia (componente controlado). */
  value?: KapiuaraDateRange | undefined;
  /** Se llama con el rango completo (al elegir la segunda fecha o al tipear) o vacío al borrar. */
  onChange?: ((value: KapiuaraDateRange) => void) | undefined;
  /** Texto de ejemplo del campo. */
  placeholder?: string | undefined;
  /** Deshabilita el campo y el botón del calendario. */
  disabled?: boolean | undefined;
  /** `id` del campo de texto (para asociarlo a un `<label>`). */
  id?: string | undefined;
  /**
   * Nombre para formularios nativos: dos `<input type="hidden">`, `name.from` y `name.to`, con cada punta en
   * `yyyy-mm-dd` (vacías sin rango). El campo de texto no lleva `name`.
   */
  name?: string | undefined;
  /** Clase del envoltorio (campo + calendario). */
  className?: string | undefined;
  /** Estilo del envoltorio; `id` es el del campo de texto. */
  style?: CSSProperties | undefined;
  /** Nombre accesible del campo de texto cuando no hay `<label>` visible. */
  "aria-label"?: string | undefined;
  /** Textos del calendario y de la pista. */
  labels?: KapiuaraLabelsOverride<KapiuaraDateRangePickerLabels> | undefined;
  /** Ref al `<input>` de texto. */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Se dispara cuando el foco sale del control (pasar al calendario o al botón no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
};

const rangeKey = (r: KapiuaraDateRange) => `${r.from?.getTime() ?? ""}-${r.to?.getTime() ?? ""}`;

/**
 * Rango de fechas propio (sin librería), con el mismo look que `KapiuaraDatePicker`. En el calendario, el
 * primer click marca el inicio y el segundo el fin (en cualquier orden; el hover previsualiza). También
 * se puede tipear `dd/mm/aaaa – dd/mm/aaaa` (se parsea al salir del campo). Sólo emite rangos completos
 * o vacío: si se cierra con sólo el inicio elegido, vuelve al último rango. Teclado igual que
 * `KapiuaraDatePicker` (grilla compartida `KapiuaraCalendarGrid`): Enter/Espacio marcan cada punta.
 */
export const KapiuaraDateRangePicker = ({
  value = EMPTY_RANGE,
  onChange,
  placeholder = "dd/mm/aaaa – dd/mm/aaaa",
  disabled = false,
  id,
  name,
  className,
  style,
  "aria-label": ariaLabel,
  labels,
  ref,
  onBlur: onBlurProp
}: KapiuaraDateRangePickerProps) => {
  // Solo meses y días del locale del provider (`Intl`) sobre los defaults del rango; sin locale, los
  // defaults tal cual (objeto estable).
  const locale = useKapiuaraLocale();
  const defaults = useMemo(
    () => (locale ? { ...DEFAULT_DATE_RANGE_LABELS, ...calendarNames(locale) } : DEFAULT_DATE_RANGE_LABELS),
    [locale]
  );
  const tx = useLabels("calendar", defaults, labels);
  const field = useKapiuaraField();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<KapiuaraDateRange>(value);
  const [draft, setDraft] = useState<KapiuaraDateRange>(value);
  const [hover, setHover] = useState<Date | null>(null);
  const [text, setText] = useState(() => formatRange(value));
  const [view, setView] = useState<Date>(() => value.from ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const { inputRef, focusRequest, openFromKeyboard, openFromFocus, returnFocus } = useCalendarFocus(setOpen);

  // Sincroniza con `value` durante el render (mismo patrón que KapiuaraDatePicker).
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
      const root = rootRef.current;
      if (!root || root.contains(e.target as Node)) return;
      // Soltar el foco antes de cerrar solo si está en el calendario abierto: desmontarlo no dispara
      // blur y `onBlur` nunca llegaría. Con el foco en el campo de texto no se toca.
      const active = document.activeElement;
      if (active instanceof HTMLElement && popRef.current?.contains(active)) active.blur();
      closeRef.current();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const commit = (r: KapiuaraDateRange) => {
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
      returnFocus();
    } else setDraft(next);
  };

  const shiftMonth = (delta: number) => setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));
  const picking = !!draft.from && !draft.to;

  // Motor único: el popover inline abre hacia arriba si abajo no entra.
  const popSide = useDatePopSide(open && !disabled, fieldRef, popRef);

  return (
    <div
      className={["kapiuara-dp", "kapiuara-dp--range", className].filter(Boolean).join(" ")}
      style={style}
      ref={rootRef}
      onBlur={(e) => {
        if (focusLeaves(e.relatedTarget, e.currentTarget)) onBlurProp?.(e);
      }}
    >
      <div className="kapiuara-dp__field" ref={fieldRef}>
        <input
          ref={(el) => {
            inputRef.current = el;
            assignRef(ref, el);
          }}
          {...fieldControlProps(field, { id })}
          className="kapiuara-input kapiuara-dp__input"
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          autoComplete="off"
          inputMode="numeric"
          onChange={(e) => setText(maskRangeInput(e.target.value))}
          onFocus={openFromFocus}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
            if (e.key === "ArrowDown") {
              e.preventDefault();
              openFromKeyboard();
            }
          }}
        />
        <button
          type="button"
          className="kapiuara-dp__toggle"
          disabled={disabled}
          aria-label={tx.openPicker}
          aria-expanded={open}
          onClick={() => (open ? close() : openFromKeyboard())}
        >
          <Calendar size={16} strokeWidth={1.9} />
        </button>
      </div>
      {name && (
        <>
          <input
            type="hidden"
            name={`${name}.from`}
            value={formDateValue(sel.from, "date")}
            disabled={disabled}
          />
          <input
            type="hidden"
            name={`${name}.to`}
            value={formDateValue(sel.to, "date")}
            disabled={disabled}
          />
        </>
      )}

      {open && !disabled && (
        <div
          ref={popRef}
          className={`kapiuara-dp__pop${popSide === "top" ? " kapiuara-dp__pop--up" : ""}`}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault();
            close();
            returnFocus();
          }}
        >
          <div className="kapiuara-dp__cal">
            <div className="kapiuara-dp__head">
              <button
                type="button"
                className="kapiuara-dp__nav"
                aria-label={tx.prevMonth}
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={15} strokeWidth={2.2} />
              </button>
              <span className="kapiuara-dp__title">{monthTitle(view, tx.months)}</span>
              <button
                type="button"
                className="kapiuara-dp__nav"
                aria-label={tx.nextMonth}
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={15} strokeWidth={2.2} />
              </button>
            </div>
            <KapiuaraCalendarGrid
              view={view}
              onViewChange={setView}
              labels={tx}
              focusTarget={draft.from}
              focusRequest={focusRequest}
              isSelected={(d) => rangeDayState(d, draft, null) !== null}
              dayClassName={(d) => {
                const state = rangeDayState(d, draft, picking ? hover : null);
                const edge = state === "start" || state === "end" || state === "single";
                return [edge && "kapiuara-dp__day--sel", state && `kapiuara-dp__day--${state}`]
                  .filter(Boolean)
                  .join(" ");
              }}
              onPick={pickDay}
              onDayHover={(d) => {
                if (d === null) setHover(null);
                else if (picking) setHover(d);
              }}
            />
            <div className="kapiuara-dp__foot">
              <button
                type="button"
                className="kapiuara-dp__link"
                onClick={() => {
                  commit(EMPTY_RANGE);
                  setOpen(false);
                }}
              >
                {tx.clear}
              </button>
              <span className="kapiuara-dp__hint" aria-live="polite">
                {picking ? tx.pickEnd : tx.pickStart}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
