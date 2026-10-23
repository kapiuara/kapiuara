import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type Ref } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import {
  formatValue,
  formDateValue,
  hasCalendar,
  minuteOptions,
  hasTime,
  maskInput,
  pad,
  parseText,
  sameDay,
  type KapiuaraDatePickerMode,
  localizedCalendarLabels,
  monthTitle,
  type KapiuaraCalendarLabels
} from "./datePickerLogic";
import { useKapiuaraLocale, useLabels } from "../locale/KapiuaraLocaleProvider";
import { useKapiuaraField } from "./KapiuaraField";
import { assignRef, fieldControlProps, focusLeaves } from "./fieldLogic";
import { KapiuaraCalendarGrid } from "./KapiuaraCalendarGrid";
import { useCalendarFocus } from "./useCalendarFocus";
import { useDatePopSide } from "./useDatePopSide";
import "./KapiuaraDatePicker.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type { KapiuaraDatePickerMode };

export type KapiuaraDatePickerProps = {
  /** Qué se elige: sólo fecha, sólo hora, o ambas. */
  mode?: KapiuaraDatePickerMode;
  /** Valor actual. Se re-sincroniza cada vez que cambia (componente controlado). */
  value?: Date | null;
  /** Se llama al elegir, tipear (al salir del campo) o borrar. `null` = vacío. */
  onChange?: (value: Date | null) => void;
  /** Texto de ejemplo del campo; por defecto depende de `mode` (`dd/mm/aaaa`, `hh:mm`…). */
  placeholder?: string;
  /** Deshabilita el campo y el botón del calendario. */
  disabled?: boolean;
  /** `id` del campo de texto (para asociarlo a un `<label>`). */
  id?: string;
  /**
   * Nombre para formularios nativos: un `<input type="hidden">` con el valor como lo serializa el input
   * nativo (`yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode`; vacío sin fecha). El campo de texto no lleva `name`.
   */
  name?: string;
  /** Clase del envoltorio (campo + calendario). */
  className?: string;
  /** Estilo del envoltorio; `id` es el del campo de texto. */
  style?: CSSProperties;
  /** Nombre accesible del campo de texto cuando no hay `<label>` visible. */
  "aria-label"?: string;
  /** Textos del calendario (meses, días, botones). */
  labels?: KapiuaraLabelsOverride<KapiuaraCalendarLabels> | undefined;
  /** Paso de la columna de minutos (`15` → 00, 15, 30, 45). Tipear sigue aceptando cualquier minuto. @default 1 */
  minuteStep?: number;
  /** Ref al `<input>` de texto. */
  ref?: Ref<HTMLInputElement>;
  /** Se dispara cuando el foco sale del control (pasar al calendario o al botón no cuenta). */
  onBlur?: (event: FocusEvent<HTMLDivElement>) => void;
};

const DEFAULT_PLACEHOLDER: Record<KapiuaraDatePickerMode, string> = {
  date: "dd/mm/aaaa",
  time: "hh:mm",
  datetime: "dd/mm/aaaa hh:mm"
};

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/**
 * Date picker propio (sin librería): calendario + hora, Suave y dark-aware.
 * Se puede ELEGIR con el picker o TIPEAR (máscara dd/mm/aaaa, hh:mm; se parsea al salir del campo).
 * Controlado: si `value` cambia desde afuera, el texto, la selección y el mes visible se sincronizan.
 * Teclado: abrir con el botón (o Flecha abajo en el campo) enfoca el día elegido (u hoy) en la grilla;
 * Escape cierra y devuelve el foco al campo.
 */
export const KapiuaraDatePicker = ({
  mode = "date",
  value = null,
  onChange,
  placeholder,
  disabled = false,
  id,
  name,
  className,
  style,
  "aria-label": ariaLabel,
  labels,
  minuteStep = 1,
  ref,
  onBlur: onBlurProp
}: KapiuaraDatePickerProps) => {
  // Meses y días del locale del provider (`Intl`); el resto del copy, de los defaults/labels.
  const locale = useKapiuaraLocale();
  const tx = useLabels("calendar", localizedCalendarLabels(locale), labels);
  const field = useKapiuaraField();
  const showCal = hasCalendar(mode);
  const showTime = hasTime(mode);

  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<Date | null>(value);
  const [text, setText] = useState(() => formatValue(value, mode));
  const [view, setView] = useState<Date>(() => value ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const { inputRef, focusRequest, openFromKeyboard, openFromFocus, returnFocus } = useCalendarFocus(setOpen);

  // Sincroniza con `value` durante el render (patrón recomendado por React, sin efecto ni parpadeo).
  const valueKey = value ? value.getTime() : null;
  const [syncedKey, setSyncedKey] = useState(valueKey);
  const [syncedMode, setSyncedMode] = useState(mode);
  if (syncedKey !== valueKey || syncedMode !== mode) {
    setSyncedKey(valueKey);
    setSyncedMode(mode);
    setSel(value);
    setText(formatValue(value, mode));
    if (value) setView(value);
  }

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const root = rootRef.current;
      if (!root || root.contains(e.target as Node)) return;
      // Soltar el foco antes de cerrar solo si está en el calendario abierto: desmontarlo no dispara
      // blur y `onBlur` nunca llegaría. Con el foco en el campo de texto no se toca.
      const active = document.activeElement;
      if (active instanceof HTMLElement && popRef.current?.contains(active)) active.blur();
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const commit = (d: Date | null) => {
    setSel(d);
    setText(formatValue(d, mode));
    onChange?.(d);
  };

  const onBlur = () => {
    if (!text.trim()) {
      if (sel) commit(null);
      return;
    }
    const d = parseText(text, mode, sel);
    if (d === undefined) {
      setText(formatValue(sel, mode));
    } else {
      if (d && sel && d.getTime() === sel.getTime()) setText(formatValue(d, mode));
      else commit(d);
      if (d) setView(d);
    }
  };

  const pickDay = (date: Date) => {
    const base = sel ?? new Date();
    const d = new Date(date);
    if (showTime) d.setHours(base.getHours(), base.getMinutes());
    commit(d);
    if (!showTime) returnFocus();
  };

  const pickTime = (hh: number | null, mm: number | null) => {
    const d = new Date(sel ?? new Date());
    if (hh != null) d.setHours(hh);
    if (mm != null) d.setMinutes(mm);
    commit(d);
  };

  const shiftMonth = (delta: number) => setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));

  // Motor único: el popover inline abre hacia arriba si abajo no entra.
  const popSide = useDatePopSide(open && !disabled, fieldRef, popRef);

  return (
    <div
      className={["kapiuara-dp", className].filter(Boolean).join(" ")}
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
          placeholder={placeholder ?? DEFAULT_PLACEHOLDER[mode]}
          disabled={disabled}
          aria-label={ariaLabel}
          autoComplete="off"
          inputMode="numeric"
          onChange={(e) => setText(maskInput(e.target.value, mode))}
          onFocus={openFromFocus}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown" && showCal) {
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
          onClick={() => (open ? setOpen(false) : openFromKeyboard())}
        >
          {showCal ? <Calendar size={16} strokeWidth={1.9} /> : <Clock size={16} strokeWidth={1.9} />}
        </button>
      </div>
      {name && <input type="hidden" name={name} value={formDateValue(sel, mode)} disabled={disabled} />}

      {open && !disabled && (
        <div
          ref={popRef}
          className={`kapiuara-dp__pop${popSide === "top" ? " kapiuara-dp__pop--up" : ""}`}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault();
            returnFocus();
          }}
        >
          {showCal && (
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
                focusTarget={sel}
                focusRequest={focusRequest}
                isSelected={(d) => sameDay(d, sel)}
                dayClassName={(d) => sameDay(d, sel) && "kapiuara-dp__day--sel"}
                onPick={pickDay}
              />
              <div className="kapiuara-dp__foot">
                <button
                  type="button"
                  className="kapiuara-dp__link"
                  onClick={() => {
                    commit(null);
                    setOpen(false);
                  }}
                >
                  {tx.clear}
                </button>
                <button
                  type="button"
                  className="kapiuara-dp__link"
                  onClick={() => {
                    const d = new Date();
                    setView(d);
                    pickDay(d);
                  }}
                >
                  {tx.today}
                </button>
              </div>
            </div>
          )}
          {showTime && (
            <div className="kapiuara-dp__time">
              <div className="kapiuara-dp__time-cols">
                <div className="kapiuara-dp__time-col">
                  {HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={`kapiuara-dp__time-opt${sel?.getHours() === h ? " kapiuara-dp__time-opt--sel" : ""}`}
                      onClick={() => pickTime(h, null)}
                    >
                      {pad(h)}
                    </button>
                  ))}
                </div>
                <div className="kapiuara-dp__time-col">
                  {minuteOptions(minuteStep, sel?.getMinutes()).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`kapiuara-dp__time-opt${sel?.getMinutes() === m ? " kapiuara-dp__time-opt--sel" : ""}`}
                      onClick={() => pickTime(null, m)}
                    >
                      {pad(m)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
