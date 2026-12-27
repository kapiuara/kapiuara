import type { KapiWeekday } from "../locale/localeLogic";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
  type Ref
} from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import {
  chipFieldSize,
  datePatternFor,
  formatValue,
  formDateValue,
  hasCalendar,
  minuteOptions,
  hasTime,
  maskInput,
  pad,
  parseText,
  dayInBounds,
  sameDay,
  validDateOrNull,
  type KapiDatePickerMode,
  localizedCalendarLabels,
  monthTitle,
  type KapiCalendarLabels,
  type KapiDatePickerVariant,
  pickerIsChip
} from "./datePickerLogic";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import { useOwnField } from "./ownField";
import { resolveChipLabel } from "./selectLogic";
import { useOutsidePress } from "../../hooks/useOutsidePress";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useFormReset } from "../../hooks/useFormReset";
import {
  assignRef,
  fieldControlProps,
  focusLeaves,
  resolveReadOnly,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import { KapiCalendarGrid } from "./KapiCalendarGrid";
import { DATE_PICKER_SLOTS } from "./datePickerSlots";
import type { KapiClassNames } from "../slotCatalog";
import { controlSizeName, withControlSize, type KapiControlSize, type KapiSize } from "../scaleLogic";
import { filterChipClasses } from "./filterChipLogic";
import { slot } from "../slotsLogic";
import { useCalendarFocus } from "./useCalendarFocus";
import { formatIsoDate, parseIsoDate } from "./isoDateLogic";
import { RejectionReason } from "./RejectionReason";
import { useDateRejection, useRejectionNotice } from "./useDateRejection";
import { DatePopover, tabIntoCalendar } from "./datePopover";
import "./filterChip.css";
import "./KapiDatePicker.css";
import "./inputAutofill.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { activeHTMLElementOf } from "../../hooks/ownerDocument";

export type { KapiDatePickerMode };

/** Partes de `KapiDatePicker` que acepta `classNames`. */
export type KapiDatePickerClassNames = KapiClassNames<"datePicker">;

export type KapiDatePickerProps = {
  /**
   * En qué hablan `value`, `defaultValue`, `onChange`, `min` y `max`: `"date"`, objetos `Date`; `"iso"`, el
   * texto que mandan las APIs (ver `KapiDatePickerIsoProps`).
   * @default "date"
   */
  valueType?: "date" | undefined;
  /** Qué se elige: sólo fecha, sólo hora, o ambas. */
  mode?: KapiDatePickerMode | undefined;
  /**
   * Valor actual; con él (incluido `null`, «vacío») el campo es controlado: elegir o tipear sólo
   * avisa con `onChange` y el campo muestra lo que diga `value`.
   */
  value?: Date | null | undefined;
  /** Valor inicial sin controlar (sin `value`): el campo guarda lo elegido. @default null */
  defaultValue?: Date | null | undefined;
  /** Se llama al elegir, tipear (al salir del campo) o borrar. `null` = vacío. */
  onChange?: ((value: Date | null) => void) | undefined;
  /**
   * Texto de ejemplo del campo; por defecto depende de `mode` y del locale del provider (`dd/mm/aaaa`,
   * `mm/dd/yyyy` en `en-US`, `hh:mm`…).
   */
  placeholder?: string | undefined;
  /**
   * `field` (campo de formulario) o `chip` (chip de una fila de filtros, como `KapiSelect variant="chip"`).
   * Sin ella, la infieren `icon` y `chipLabel`, que sólo tienen sentido en un chip; para una
   * etiqueta de campo pasá `variant="field"`.
   */
  variant?: KapiDatePickerVariant | undefined;
  /** Ícono (lucide-react) a la izquierda del chip; sólo en el chip (sin `variant`, también lo arma). */
  icon?: ReactNode;
  /** Prefijo del chip ("Fecha: 19/10/2026"); también nombra al campo si no hay `aria-label` ni `KapiField`. */
  chipLabel?: string | undefined;
  /**
   * Etiqueta del campo: con `label` o `help` el picker se envuelve en un `KapiField`, como `KapiInput`.
   * En el chip el prefijo es `chipLabel`, no esta prop.
   */
  label?: ReactNode | undefined;
  /**
   * Escala de control compartida: `xs` · `sm` · `md` · `lg` · `xl`, o el alto en px. Como campo y como chip.
   * @default "md"
   */
  size?: KapiControlSize | undefined;
  /** Ayuda / mensaje de error bajo el campo (envuelve el picker en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al envoltorio del picker. */
  fieldClassName?: string | undefined;
  /**
   * Dónde va la ayuda del campo propio: `below` bajo el control, `above` entre la etiqueta y el
   * control. El mensaje de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la etiqueta, en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * Con `false` el mensaje de `error` no lleva `role="alert"`: sigue atado al control por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /**
   * Solo lectura: el campo se enfoca y su texto se copia, pero no se tipea ni abre el calendario
   * (`readonly` en el campo). Sin la prop, lo toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Deshabilita el campo y el botón del calendario. */
  disabled?: boolean | undefined;
  /** `id` del campo de texto (para asociarlo a un `<label>`). */
  id?: string | undefined;
  /**
   * Nombre para formularios nativos: un `<input type="hidden">` con el valor como lo serializa el input
   * nativo (`yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode`; vacío sin fecha). El campo de texto no lleva `name`.
   */
  name?: string | undefined;
  /** Clase del envoltorio (campo + calendario). */
  className?: string | undefined;
  /** Clases por parte: `classNames={{ day: "mi-dia" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiDatePickerClassNames | undefined;
  /** Estilo del envoltorio; `id` es el del campo de texto. */
  style?: CSSProperties | undefined;
  /** Nombre accesible del campo de texto cuando no hay `<label>` visible. */
  "aria-label"?: string | undefined;
  /** Textos del calendario (meses, días, botones). */
  labels?: KapiLabelsOverride<KapiCalendarLabels> | undefined;
  /** Paso de la columna de minutos (`15` → 00, 15, 30, 45). Tipear sigue aceptando cualquier minuto. @default 1 */
  minuteStep?: number | undefined;
  /** Marca el campo inválido (`aria-invalid` en el campo de texto). Sin la prop, lo toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Marca el campo obligatorio (`aria-required` en el campo de texto). Sin la prop, lo toma del `KapiField`. */
  required?: boolean | undefined;
  /** Ref al `<input>` de texto. */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Se dispara cuando el foco sale del control (pasar al calendario o al botón no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /**
   * Primer día de la semana (0 = domingo … 6 = sábado). Sin valor, el de `KapiLocaleProvider`
   * (`weekStartsOn` o el de su `locale`); sin provider, lunes.
   */
  weekStartsOn?: KapiWeekday | undefined;
  /**
   * Primer día elegible (se compara por día, también en `datetime`). En el calendario los anteriores
   * se ven deshabilitados y no se eligen; una fecha anterior tipeada no se acepta: queda a la vista, marcada como inválida.
   */
  min?: Date | undefined;
  /**
   * Se llama cuando un texto tipeado no se acepta: `invalid` si no se entiende como fecha, `out-of-range`
   * si queda fuera de `min`/`max`. El texto queda a la vista marcado como inválido y el valor no cambia; con
   * Escape vuelve el anterior. Para mostrarle a la persona el motivo a tu manera (un toast): sin ella, el
   * campo lo escribe solo debajo, hasta el próximo cambio.
   */
  onInputReject?: ((text: string, reason: "invalid" | "out-of-range") => void) | undefined;
  /**
   * `true` cuando queda a la vista un texto que no se aceptó, `false` cuando se corrige o se descarta. El
   * valor sigue siendo el anterior: con `true`, no lo guardes. Un `<form>` sin `noValidate` ya frena el envío solo.
   * Si el campo se desmonta con el texto sin corregir (otra página de una tabla, un paso anterior), el texto se
   * pierde y llega `false` con `"unmounted"`: es el momento de avisarlo, si hace falta.
   */
  onInvalidChange?: ((invalid: boolean, why?: "unmounted") => void) | undefined;
  /**
   * Último día elegible (se compara por día, también en `datetime`). En el calendario los posteriores
   * se ven deshabilitados y no se eligen; una fecha posterior tipeada no se acepta: queda a la vista, marcada como inválida.
   */
  max?: Date | undefined;
};

/**
 * Las props con `valueType="iso"`: texto `yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode`, en hora
 * local y sin zona, como un input nativo. Vacío es `""`; al entrar también vale `null`.
 */
export type KapiDatePickerIsoProps = Omit<
  KapiDatePickerProps,
  "valueType" | "value" | "defaultValue" | "onChange" | "min" | "max"
> & {
  valueType: "iso";
  /** Valor actual; con él (incluidos `""` y `null`, «vacío») el campo es controlado. */
  value?: string | null | undefined;
  /** Valor inicial sin controlar. */
  defaultValue?: string | null | undefined;
  /** Se llama al elegir, tipear (al salir del campo) o borrar. `""` = vacío. */
  onChange?: ((value: string) => void) | undefined;
  /** Primer día elegible (`yyyy-mm-dd`); `""` o `null` = sin tope. */
  min?: string | null | undefined;
  /** Último día elegible (`yyyy-mm-dd`); `""` o `null` = sin tope. */
  max?: string | null | undefined;
};

/** Placeholder por modo: el molde de la fecha del locale (`dd/mm/aaaa`), la hora o las dos. */
const placeholderFor = (mode: KapiDatePickerMode, date: string): string =>
  mode === "time" ? "hh:mm" : mode === "datetime" ? `${date} hh:mm` : date;

const HOURS = Array.from({ length: 24 }, (_, h) => h);

const KapiDatePickerBase = (props: KapiDatePickerProps) => {
  const {
    mode = "date",
    value,
    defaultValue,
    onChange,
    placeholder,
    variant,
    icon,
    chipLabel: chipLabelProp,
    label: labelProp,
    size,
    help,
    error,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    readOnly: readOnlyProp,
    disabled = false,
    id,
    name,
    className,
    classNames,
    style,
    "aria-label": ariaLabel,
    labels,
    minuteStep = 1,
    invalid,
    required,
    ref,
    onBlur: onBlurProp,
    weekStartsOn,
    min,
    onInputReject,
    onInvalidChange,
    max
  } = props;
  // Meses y días del locale del provider (`Intl`); el resto del copy, de los defaults/labels.
  const locale = useKapiLocale();
  const tx = useLabels("calendar", localizedCalendarLabels(locale), labels);
  // Orden y separador de la fecha escrita, del mismo locale (`dd/mm/aaaa` sin él o en castellano).
  const pattern = useMemo(() => datePatternFor(locale), [locale]);
  const showCal = hasCalendar(mode);
  const showTime = hasTime(mode);

  // El lugar del ícono y del rótulo es ADENTRO del chip, igual que en KapiSelect, así que no hay una
  // variante "ícono sin chip".
  const chip = pickerIsChip({ variant, icon, chipLabel: chipLabelProp });
  const { chipLabel: label, fieldLabel } = resolveChipLabel({
    chip,
    chipLabel: chipLabelProp,
    label: labelProp
  });
  const controlled = value !== undefined;
  // Un `Invalid Date` vale como vacío: su `getTime()` es NaN y la sincronización de abajo no cerraría.
  const [sel, setSel, , resetSel] = useControllableState<Date | null>(
    value === undefined ? undefined : validDateOrNull(value),
    validDateOrNull(defaultValue ?? null),
    onChange
  );
  const rejection = useDateRejection({
    active: !onInputReject && (fieldLabel != null || help != null),
    tx,
    min,
    max,
    pattern
  });
  const own = useOwnField({
    id,
    label: fieldLabel,
    help,
    error: error ?? rejection.message,
    required,
    invalid,
    readOnly: readOnlyProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
  });
  const field = own.field;
  const readOnly = resolveReadOnly(readOnlyProp, field);
  // Con un error ya escrito en el campo (el propio o el de un `KapiField` de la app), alcanza con ése.
  const reasonId = useId();
  const showReason = rejection.held && rejection.reason !== "" && !onInputReject && !field?.invalid;
  const hint = placeholder ?? placeholderFor(mode, pattern.placeholder);
  const autoId = useId();
  const inputId = id ?? field?.controlId ?? (chip ? autoId : undefined);
  // El borde rojo sale de la MISMA resolución que el `aria-invalid`: una sola regla, no dos.
  const a11y = fieldControlProps(field, {
    id: inputId,
    describedBy: showReason ? reasonId : undefined,
    invalid: rejection.held || invalid,
    required
  });

  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => formatValue(sel, mode, pattern));
  const [view, setView] = useState<Date>(() => sel ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const rootWithReset = useMergedRefs<HTMLDivElement>(
    rootRef,
    useFormReset(() => {
      resetSel();
      rejection.clear();
      setText(formatValue(controlled ? sel : validDateOrNull(defaultValue ?? null), mode, pattern));
    })
  );
  const fieldRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const { inputRef, focusRequest, openFromKeyboard, openFromFocus, returnFocus } = useCalendarFocus(setOpen);
  useRejectionNotice(inputRef, rejection, onInvalidChange);

  // Sincroniza con el valor durante el render (patrón recomendado por React, sin efecto ni parpadeo).
  const valueKey = sel ? sel.getTime() : null;
  const [syncedKey, setSyncedKey] = useState(valueKey);
  const [syncedMode, setSyncedMode] = useState(mode);
  const [syncedPattern, setSyncedPattern] = useState(pattern);
  if (syncedKey !== valueKey || syncedMode !== mode || syncedPattern !== pattern) {
    rejection.clear();
    setSyncedKey(valueKey);
    setSyncedMode(mode);
    setSyncedPattern(pattern);
    setText(formatValue(sel, mode, pattern));
    if (sel) setView(sel);
  }

  // Click fuera del control: soltar el foco antes de cerrar solo si está en el calendario abierto
  // (desmontarlo no dispara blur y `onBlur` nunca llegaría). Con el foco en el campo no se toca.
  // Sólo se escucha con el calendario abierto: cerrado no hay nada que cerrar ni foco que soltar (lo
  // tipeado se confirma en el `onBlur` del campo), y cada picker cerrado sumaba trabajo a todos los
  // `pointerdown` de la página. Sigue el estado `open` (no lo que se dibuja), así un picker que se
  // deshabilita abierto se cierra igual con el próximo clic afuera.
  useOutsidePress(open, [rootRef, popRef], () => {
    const active = activeHTMLElementOf(rootRef.current);
    if (active && popRef.current?.contains(active)) active.blur();
    setOpen(false);
  });

  // Controlado, el texto vuelve al valor del padre; si el padre lo actualiza, la sincronización de
  // arriba pone el nuevo en el próximo render.
  const commit = (d: Date | null) => {
    rejection.clear();
    setSel(d);
    setText(formatValue(controlled ? sel : d, mode, pattern));
  };

  // Descarta lo escrito sin aceptar y muestra otra vez el valor.
  const restore = () => {
    rejection.clear();
    setText(formatValue(sel, mode, pattern));
  };

  // Al salir del campo y con Enter, que envía el formulario sin sacar el foco. Devuelve si el texto se aceptó.
  const confirmText = (): boolean => {
    // Sin tocar no hay nada que aceptar: un valor guardado fuera de `min`/`max` no es un error de quien pasa.
    if (!rejection.held && text === formatValue(sel, mode, pattern)) return true;
    if (!text.trim()) {
      if (sel) commit(null);
      return true;
    }
    const parsed = parseText(text, mode, sel, new Date(), pattern);
    // Fuera de `min`/`max` vale como inválida. En "time" no hay día que comparar.
    const outOfRange = parsed != null && showCal && !dayInBounds(parsed, min, max);
    const d = outOfRange ? undefined : parsed;
    if (d === undefined) {
      const reason = outOfRange ? "out-of-range" : "invalid";
      rejection.reject(text, reason);
      // Se vuelve a mirar en cada salida (`min`/`max` pueden cambiar), pero se avisa una vez por texto.
      if (!rejection.held) onInputReject?.(text, reason);
      return false;
    }
    if (d && sel && d.getTime() === sel.getTime()) restore();
    else commit(d);
    if (d) setView(d);
    return true;
  };

  const pickDay = (date: Date) => {
    if (!dayInBounds(date, min, max)) return;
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

  return own.wrap(
    <div
      {...slot(
        DATE_PICKER_SLOTS,
        "root",
        classNames,
        chip && "kapi-dp--chip",
        readOnly && "kapi-dp--readonly",
        className
      )}
      style={withControlSize(size, style)}
      ref={rootWithReset}
      onBlur={(e) => {
        if (!focusLeaves(e.relatedTarget, rootRef.current, popRef.current)) return;
        // Tab a otro campo: el calendario no queda abierto encima de él.
        if (e.relatedTarget) setOpen(false);
        onBlurProp?.(e);
      }}
    >
      <div {...slot(DATE_PICKER_SLOTS, "field", classNames, chip && filterChipClasses(size))} ref={fieldRef}>
        {chip && icon}
        {label && (
          <label {...slot(DATE_PICKER_SLOTS, "label", classNames)} htmlFor={inputId}>
            {label}:
          </label>
        )}
        <input
          ref={(el) => {
            inputRef.current = el;
            assignRef(ref, el);
          }}
          {...a11y}
          {...(chip ? { size: chipFieldSize(hint) } : {})}
          {...slot(
            DATE_PICKER_SLOTS,
            "input",
            classNames,
            "kapi-input",
            !chip && `kapi-input--${controlSizeName(size)}`,
            a11y["aria-invalid"] && "kapi-input--err"
          )}
          style={
            chip
              ? undefined
              : ({ "--kapi-dp-chars": placeholderFor(mode, pattern.placeholder).length } as CSSProperties)
          }
          value={text}
          placeholder={hint}
          disabled={disabled}
          readOnly={readOnly || undefined}
          aria-label={ariaLabel}
          autoComplete="off"
          data-rejected={rejection.held || undefined}
          inputMode="numeric"
          onChange={(e) => {
            rejection.clear();
            setText(maskInput(e.target.value, mode, pattern));
          }}
          onFocus={readOnly ? undefined : openFromFocus}
          onBlur={() => void confirmText()}
          onKeyDown={(e) => {
            // Con el calendario abierto, Escape es de esta capa: no llega al modal que la contiene.
            // Con un texto sin aceptar también: descarta el texto y no cierra el modal.
            if (e.key === "Escape" && (open || rejection.held)) {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              if (rejection.held) restore();
            }
            if (e.key === "Enter" && !readOnly) confirmText();
            // Tab pasa por el botón del campo, con el calendario abierto; con un texto rechazado taparía el motivo.
            if (e.key === "Tab" && open && !confirmText()) setOpen(false);
            if (e.key === "ArrowDown" && showCal && !readOnly) {
              e.preventDefault();
              openFromKeyboard();
            }
          }}
        />
        <button
          type="button"
          {...slot(DATE_PICKER_SLOTS, "toggle", classNames)}
          disabled={disabled || readOnly}
          aria-label={tx.openPicker}
          aria-expanded={open}
          onKeyDown={(e) => tabIntoCalendar(e, popRef)}
          onClick={() => (open ? setOpen(false) : openFromKeyboard())}
        >
          {showCal ? <Calendar size={16} strokeWidth={1.9} /> : <Clock size={16} strokeWidth={1.9} />}
        </button>
      </div>
      {showReason && (
        <RejectionReason
          id={reasonId}
          text={rejection.reason}
          announce={errorAnnounce !== false}
          attrs={slot(DATE_PICKER_SLOTS, "reason", classNames, "kapi-help kapi-help--err")}
        />
      )}
      {name && <input type="hidden" name={name} value={formDateValue(sel, mode)} disabled={disabled} />}

      <DatePopover
        open={open && !disabled && !readOnly}
        fieldRef={fieldRef}
        popRef={popRef}
        attrs={slot(DATE_PICKER_SLOTS, "popover", classNames)}
        onEscape={returnFocus}
        onTabOut={() => setOpen(false)}
      >
        {showCal && (
          <div {...slot(DATE_PICKER_SLOTS, "calendar", classNames)}>
            <div {...slot(DATE_PICKER_SLOTS, "header", classNames)}>
              <button
                type="button"
                {...slot(DATE_PICKER_SLOTS, "nav", classNames)}
                aria-label={tx.prevMonth}
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
              </button>
              <span {...slot(DATE_PICKER_SLOTS, "title", classNames)}>{monthTitle(view, tx.months)}</span>
              <button
                type="button"
                {...slot(DATE_PICKER_SLOTS, "nav", classNames)}
                aria-label={tx.nextMonth}
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
              </button>
            </div>
            <KapiCalendarGrid
              slots={{
                grid: slot(DATE_PICKER_SLOTS, "grid", classNames),
                weekday: slot(DATE_PICKER_SLOTS, "weekday", classNames),
                day: slot(DATE_PICKER_SLOTS, "day", classNames)
              }}
              weekStartsOn={weekStartsOn}
              view={view}
              onViewChange={setView}
              labels={tx}
              focusTarget={sel}
              focusRequest={focusRequest}
              isSelected={(d) => sameDay(d, sel)}
              dayClassName={(d) => sameDay(d, sel) && "kapi-dp__day--sel"}
              onPick={pickDay}
              min={min}
              max={max}
            />
            <div {...slot(DATE_PICKER_SLOTS, "footer", classNames)}>
              <button
                type="button"
                {...slot(DATE_PICKER_SLOTS, "link", classNames)}
                onClick={() => {
                  commit(null);
                  setOpen(false);
                }}
              >
                {tx.clear}
              </button>
              <button
                type="button"
                {...slot(DATE_PICKER_SLOTS, "link", classNames)}
                disabled={!dayInBounds(new Date(), min, max)}
                onClick={() => {
                  // Medianoche, como un día de la grilla: con la hora actual, el blur volvía a avisar.
                  const d = new Date();
                  d.setHours(0, 0, 0, 0);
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
          <div {...slot(DATE_PICKER_SLOTS, "time", classNames)}>
            <div {...slot(DATE_PICKER_SLOTS, "timeColumns", classNames)}>
              <div {...slot(DATE_PICKER_SLOTS, "timeColumn", classNames)}>
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    {...slot(
                      DATE_PICKER_SLOTS,
                      "timeOption",
                      classNames,
                      sel?.getHours() === h && "kapi-dp__time-opt--sel"
                    )}
                    onClick={() => pickTime(h, null)}
                  >
                    {pad(h)}
                  </button>
                ))}
              </div>
              <div {...slot(DATE_PICKER_SLOTS, "timeColumn", classNames)}>
                {minuteOptions(minuteStep, sel?.getMinutes()).map((m) => (
                  <button
                    key={m}
                    type="button"
                    {...slot(
                      DATE_PICKER_SLOTS,
                      "timeOption",
                      classNames,
                      sel?.getMinutes() === m && "kapi-dp__time-opt--sel"
                    )}
                    onClick={() => pickTime(null, m)}
                  >
                    {pad(m)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </DatePopover>
    </div>
  );
};

/** `valueType="iso"`: traduce en el borde; adentro el campo trabaja con `Date`. */
const KapiDatePickerIso = ({
  value,
  defaultValue,
  onChange,
  min,
  max,
  valueType: _,
  ...rest
}: KapiDatePickerIsoProps) => {
  const mode = rest.mode ?? "date";
  const date = useMemo(() => parseIsoDate(value, mode), [value, mode]);
  const first = useMemo(() => parseIsoDate(min) ?? undefined, [min]);
  const last = useMemo(() => parseIsoDate(max) ?? undefined, [max]);
  return (
    <KapiDatePickerBase
      {...rest}
      value={value === undefined ? undefined : date}
      defaultValue={parseIsoDate(defaultValue, mode)}
      onChange={onChange && ((next) => onChange(formatIsoDate(next, mode)))}
      min={first}
      max={last}
    />
  );
};

/** Con `valueType="iso"` habla en texto; sin ella, en `Date`. La última firma es la que lee `ComponentProps`. */
export interface KapiDatePickerComponent {
  (props: KapiDatePickerIsoProps): ReactNode;
  (props: KapiDatePickerProps): ReactNode;
}

/**
 * Date picker propio (sin librería): calendario + hora, dark-aware.
 * Se puede ELEGIR con el picker o TIPEAR (máscara dd/mm/aaaa, hh:mm; se parsea al salir del campo).
 * Controlado con `value` (incluido `null`) o sin controlar con `defaultValue`. Cuando cambia el valor
 * (desde afuera o elegido sin controlar), el texto, la selección y el mes visible se sincronizan.
 * Teclado: abrir con el botón (o Flecha abajo en el campo) enfoca el día elegido (u hoy) en la grilla;
 * Escape cierra y devuelve el foco al campo.
 * Con `label` o `icon` el campo se dibuja como el chip de `KapiDropdown` (la misma clase
 * `.kapi-filterchip`), para una fila de filtros que mezcle los dos.
 */
export const KapiDatePicker: KapiDatePickerComponent = (
  props: KapiDatePickerProps | KapiDatePickerIsoProps
) => (props.valueType === "iso" ? <KapiDatePickerIso {...props} /> : <KapiDatePickerBase {...props} />);
