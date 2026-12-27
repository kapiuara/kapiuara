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
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DEFAULT_CALENDAR_LABELS,
  calendarNames,
  chipFieldSize,
  datePatternFor,
  formDateValue,
  monthTitle,
  pickerIsChip,
  type KapiCalendarLabels,
  type KapiDatePickerVariant
} from "./datePickerLogic";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import {
  EMPTY_RANGE,
  formatRange,
  isCompleteRange,
  maskRangeInput,
  openEndedDay,
  parseRangeText,
  rangeInBounds,
  pickRangeDay,
  rangeDayState,
  rangePlaceholder,
  sameRange,
  validRange,
  type KapiDateRange
} from "./dateRangeLogic";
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
import { DATE_RANGE_PICKER_SLOTS } from "./dateRangePickerSlots";
import type { KapiClassNames } from "../slotCatalog";
import { controlSizeName, withControlSize, type KapiControlSize, type KapiSize } from "../scaleLogic";
import { filterChipClasses } from "./filterChipLogic";
import { slot } from "../slotsLogic";
import { useCalendarFocus } from "./useCalendarFocus";
import { formatIsoRange, parseIsoDate, parseIsoRange, type KapiIsoDateRange } from "./isoDateLogic";
import { RejectionReason } from "./RejectionReason";
import { useDateRejection, useRejectionNotice } from "./useDateRejection";
import { DatePopover, tabIntoCalendar } from "./datePopover";
import "./filterChip.css";
import "./KapiDatePicker.css";
import "./inputAutofill.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { activeHTMLElementOf } from "../../hooks/ownerDocument";

export type { KapiDateRange };

/** Partes de `KapiDateRangePicker` que acepta `classNames`. */
export type KapiDateRangePickerClassNames = KapiClassNames<"dateRangePicker">;

/** Textos del rango: los del calendario más la pista de qué punta se está eligiendo. */
export type KapiDateRangePickerLabels = KapiCalendarLabels & {
  /** Pista del pie mientras no hay ninguna punta elegida. */
  pickStart: string;
  /** Pista del pie con una punta ya elegida. */
  pickEnd: string;
  /** Botón del pie que deja el rango sin fecha de fin, desde el día elegido. */
  openEnd: string;
  /** Botón del pie que deja el rango sin fecha de inicio, hasta el día elegido. */
  openStart: string;
};

export const DEFAULT_DATE_RANGE_LABELS: KapiDateRangePickerLabels = {
  ...DEFAULT_CALENDAR_LABELS,
  pickStart: "Elige la fecha de inicio",
  pickEnd: "Elige la fecha de fin",
  openEnd: "Desde esta fecha",
  openStart: "Hasta esta fecha"
};

export type KapiDateRangePickerProps = {
  /**
   * En qué hablan `value`, `defaultValue`, `onChange`, `min` y `max`: `"date"`, objetos `Date`; `"iso"`, el
   * texto que mandan las APIs (ver `KapiDateRangePickerIsoProps`).
   * @default "date"
   */
  valueType?: "date" | undefined;
  /**
   * Rango actual (`from`/`to`); con él el campo es controlado: elegir o tipear sólo avisa con
   * `onChange` y el campo muestra lo que diga `value`.
   */
  value?: KapiDateRange | undefined;
  /** Valor inicial sin controlar (sin `value`): el campo guarda el rango elegido. Sin él arranca vacío. */
  defaultValue?: KapiDateRange | undefined;
  /** Se llama con el rango completo, con una sola punta abierta, o vacío al borrar. */
  onChange?: ((value: KapiDateRange) => void) | undefined;
  /** Texto de ejemplo del campo; por defecto, el formato del locale a cada lado (`dd/mm/aaaa – dd/mm/aaaa`). */
  placeholder?: string | undefined;
  /**
   * `field` (campo de formulario) o `chip` (chip de una fila de filtros, como `KapiSelect variant="chip"`).
   * Sin ella, la infieren `icon` y `chipLabel`, que sólo tienen sentido en un chip; para una
   * etiqueta de campo pasá `variant="field"`.
   */
  variant?: KapiDatePickerVariant | undefined;
  /** Ícono (lucide-react) a la izquierda del chip; sólo en el chip (sin `variant`, también lo arma). */
  icon?: ReactNode | undefined;
  /** Prefijo del chip ("Período: 01/10/2026 – 05/10/2026"); también nombra al campo si no hay `aria-label` ni `KapiField`. */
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
   * Nombre para formularios nativos: dos `<input type="hidden">`, `name.from` y `name.to`, con cada punta en
   * `yyyy-mm-dd` (vacías sin rango). El campo de texto no lleva `name`.
   */
  name?: string | undefined;
  /** Clase del envoltorio (campo + calendario). */
  className?: string | undefined;
  /** Clases por parte: `classNames={{ day: "mi-dia" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiDateRangePickerClassNames | undefined;
  /** Estilo del envoltorio; `id` es el del campo de texto. */
  style?: CSSProperties | undefined;
  /** Nombre accesible del campo de texto cuando no hay `<label>` visible. */
  "aria-label"?: string | undefined;
  /** Textos del calendario y de la pista. */
  labels?: KapiLabelsOverride<KapiDateRangePickerLabels> | undefined;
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
   * Primer día elegible (se compara por día). En el calendario los anteriores se ven deshabilitados y
   * no se eligen; un rango tipeado con una punta anterior no se acepta: queda a la vista, marcado como inválido.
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
   * Último día elegible (se compara por día). En el calendario los posteriores se ven deshabilitados y
   * no se eligen; un rango tipeado con una punta posterior no se acepta: queda a la vista, marcado como inválido.
   */
  max?: Date | undefined;
};

/**
 * Las props con `valueType="iso"`: cada punta es texto `yyyy-mm-dd`, y una punta abierta es `""`. Al
 * entrar también vale `null` o un ISO con hora, del que se toma el día.
 */
export type KapiDateRangePickerIsoProps = Omit<
  KapiDateRangePickerProps,
  "valueType" | "value" | "defaultValue" | "onChange" | "min" | "max"
> & {
  valueType: "iso";
  /** Rango actual; con él el campo es controlado. */
  value?: { from: string | null | undefined; to: string | null | undefined } | undefined;
  /** Valor inicial sin controlar. */
  defaultValue?: { from: string | null | undefined; to: string | null | undefined } | undefined;
  /** Se llama con el rango completo, con una sola punta (la otra en `""`) o con las dos en `""`. */
  onChange?: ((value: KapiIsoDateRange) => void) | undefined;
  /** Primer día elegible; `""` o `null` = sin tope. */
  min?: string | null | undefined;
  /** Último día elegible; `""` o `null` = sin tope. */
  max?: string | null | undefined;
};

const rangeKey = (r: KapiDateRange) => `${r.from?.getTime() ?? ""}-${r.to?.getTime() ?? ""}`;

const KapiDateRangePickerBase = (props: KapiDateRangePickerProps) => {
  const {
    value,
    defaultValue,
    onChange,
    placeholder: placeholderProp,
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
  // Solo meses y días del locale del provider (`Intl`) sobre los defaults del rango; sin locale, los
  // defaults tal cual (objeto estable).
  const locale = useKapiLocale();
  // Orden y separador de la fecha escrita, del locale del provider (`dd/mm/aaaa` sin él o en castellano).
  const pattern = useMemo(() => datePatternFor(locale), [locale]);
  const placeholder = placeholderProp ?? rangePlaceholder(pattern);
  const defaults = useMemo(
    () => (locale ? { ...DEFAULT_DATE_RANGE_LABELS, ...calendarNames(locale) } : DEFAULT_DATE_RANGE_LABELS),
    [locale]
  );
  const tx = useLabels("calendar", defaults, labels);
  // El lugar del ícono y del rótulo es ADENTRO del chip, igual que en KapiSelect, así que no hay una
  // variante "ícono sin chip".
  const chip = pickerIsChip({ variant, icon, chipLabel: chipLabelProp });
  const { chipLabel: label, fieldLabel } = resolveChipLabel({
    chip,
    chipLabel: chipLabelProp,
    label: labelProp
  });
  const controlled = value !== undefined;
  const [sel, setSel, , resetSel] = useControllableState<KapiDateRange>(
    value === undefined ? undefined : validRange(value),
    validRange(defaultValue ?? EMPTY_RANGE),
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
  const autoId = useId();
  const inputId = id ?? field?.controlId ?? (chip ? autoId : undefined);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<KapiDateRange>(sel);
  const [hover, setHover] = useState<Date | null>(null);
  const [text, setText] = useState(() => formatRange(sel, pattern));
  const [view, setView] = useState<Date>(() => sel.from ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);
  const rootWithReset = useMergedRefs<HTMLDivElement>(
    rootRef,
    useFormReset(() => {
      resetSel();
      rejection.clear();
      setText(formatRange(controlled ? sel : validRange(defaultValue ?? EMPTY_RANGE), pattern));
    })
  );
  const fieldRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const { inputRef, focusRequest, openFromKeyboard, openFromFocus, returnFocus } = useCalendarFocus(setOpen);
  useRejectionNotice(inputRef, rejection, onInvalidChange);

  // Sincroniza con el valor durante el render (mismo patrón que KapiDatePicker).
  const key = rangeKey(sel);
  const [syncedKey, setSyncedKey] = useState(key);
  const [syncedPattern, setSyncedPattern] = useState(pattern);
  if (syncedKey !== key || syncedPattern !== pattern) {
    rejection.clear();
    setSyncedKey(key);
    setSyncedPattern(pattern);
    setDraft(sel);
    setText(formatRange(sel, pattern));
    if (sel.from) setView(sel.from);
  }

  const close = () => {
    setOpen(false);
    setDraft(sel);
    setHover(null);
  };

  // Click fuera del control: soltar el foco antes de cerrar solo si está en el calendario abierto
  // (desmontarlo no dispara blur y `onBlur` nunca llegaría). Con el foco en el campo no se toca.
  // Sólo se escucha con el calendario abierto: cerrado no hay nada que cerrar ni foco que soltar (lo
  // tipeado se confirma en el `onBlur` del campo), y cada picker cerrado sumaba trabajo a todos los
  // `pointerdown` de la página. Sigue el estado `open` (no lo que se dibuja), así un picker que se
  // deshabilita abierto se cierra igual con el próximo clic afuera.
  useOutsidePress(open, [rootRef, popRef], () => {
    const active = activeHTMLElementOf(rootRef.current);
    if (active && popRef.current?.contains(active)) active.blur();
    close();
  });

  // Controlado, borrador y texto vuelven al valor del padre; si el padre lo actualiza, la
  // sincronización de arriba pone el nuevo en el próximo render.
  const commit = (r: KapiDateRange) => {
    rejection.clear();
    setSel(r);
    const shown = controlled ? sel : r;
    setDraft(shown);
    setText(formatRange(shown, pattern));
  };

  // Descarta lo escrito sin aceptar y muestra otra vez el valor.
  const restore = () => {
    rejection.clear();
    setText(formatRange(sel, pattern));
  };

  // Al salir del campo y con Enter, que envía el formulario sin sacar el foco. Devuelve si el texto se aceptó.
  const confirmText = (): boolean => {
    // Sin tocar no hay nada que aceptar: un valor guardado fuera de `min`/`max` no es un error de quien pasa.
    if (!rejection.held && text === formatRange(sel, pattern)) return true;
    const parsed = parseRangeText(text, pattern);
    if (parsed === null) {
      if (sel.from || sel.to) commit(EMPTY_RANGE);
      return true;
    }
    // Una punta fuera de `min`/`max` vale como texto inválido.
    if (parsed === undefined || !rangeInBounds(parsed, min, max)) {
      const reason = parsed === undefined ? "invalid" : "out-of-range";
      rejection.reject(text, reason);
      // Se vuelve a mirar en cada salida (`min`/`max` pueden cambiar), pero se avisa una vez por texto.
      if (!rejection.held) onInputReject?.(text, reason);
      return false;
    }
    if (sameRange(parsed, sel)) restore();
    else commit(parsed);
    if (parsed.from) setView(parsed.from);
    return true;
  };

  const pickDay = (date: Date) => {
    const next = pickRangeDay(draft, date);
    setHover(null);
    if (isCompleteRange(next)) {
      commit(next);
      returnFocus();
    } else setDraft(next);
  };

  // Confirmar una punta abierta es una acción aparte del click en el día, y no un cierre del
  // popover con borrador a medias: el primer click no puede saber si querés una punta o dos, así que
  // la decisión la toma el usuario acá; recién entonces se emite y se cierra, como un rango completo.
  const confirmOpen = (range: KapiDateRange) => {
    setHover(null);
    commit(range);
    returnFocus();
  };

  const shiftMonth = (delta: number) => setView(new Date(view.getFullYear(), view.getMonth() + delta, 1));
  const picking = !!draft.from && !draft.to;
  // Sin un único día elegido no hay punta que dejar abierta: los botones no se dibujan.
  const openDay = openEndedDay(draft);

  return own.wrap(
    <div
      {...slot(
        DATE_RANGE_PICKER_SLOTS,
        "root",
        classNames,
        "kapi-dp--range",
        chip && "kapi-dp--chip",
        readOnly && "kapi-dp--readonly",
        className
      )}
      style={withControlSize(size, style)}
      ref={rootWithReset}
      onBlur={(e) => {
        if (!focusLeaves(e.relatedTarget, rootRef.current, popRef.current)) return;
        // Tab a otro campo: el calendario no queda abierto encima de él.
        if (e.relatedTarget) close();
        onBlurProp?.(e);
      }}
    >
      <div
        {...slot(DATE_RANGE_PICKER_SLOTS, "field", classNames, chip && filterChipClasses(size))}
        ref={fieldRef}
      >
        {chip && icon}
        {label && (
          <label {...slot(DATE_RANGE_PICKER_SLOTS, "label", classNames)} htmlFor={inputId}>
            {label}:
          </label>
        )}
        <input
          ref={(el) => {
            inputRef.current = el;
            assignRef(ref, el);
          }}
          {...fieldControlProps(field, {
            id: inputId,
            describedBy: showReason ? reasonId : undefined,
            invalid: rejection.held || invalid,
            required
          })}
          {...(chip ? { size: chipFieldSize(placeholder) } : {})}
          {...slot(
            DATE_RANGE_PICKER_SLOTS,
            "input",
            classNames,
            "kapi-input",
            !chip && `kapi-input--${controlSizeName(size)}`
          )}
          style={
            chip ? undefined : ({ "--kapi-dp-chars": rangePlaceholder(pattern).length } as CSSProperties)
          }
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly || undefined}
          aria-label={ariaLabel}
          autoComplete="off"
          data-rejected={rejection.held || undefined}
          inputMode="numeric"
          onChange={(e) => {
            rejection.clear();
            setText(maskRangeInput(e.target.value, pattern));
          }}
          onFocus={readOnly ? undefined : openFromFocus}
          onBlur={() => void confirmText()}
          onKeyDown={(e) => {
            // Con el calendario abierto, Escape es de esta capa: no llega al panel que la contiene.
            // Con un texto sin aceptar también: descarta el texto y no cierra el modal.
            if (e.key === "Escape" && (open || rejection.held)) {
              e.preventDefault();
              e.stopPropagation();
              close();
              if (rejection.held) restore();
            }
            if (e.key === "Enter" && !readOnly) confirmText();
            // Tab pasa por el botón del campo, con el calendario abierto; con un texto rechazado taparía el motivo.
            if (e.key === "Tab" && open && !confirmText()) close();
            if (e.key === "ArrowDown" && !readOnly) {
              e.preventDefault();
              openFromKeyboard();
            }
          }}
        />
        <button
          type="button"
          {...slot(DATE_RANGE_PICKER_SLOTS, "toggle", classNames)}
          disabled={disabled || readOnly}
          aria-label={tx.openPicker}
          aria-expanded={open}
          onKeyDown={(e) => tabIntoCalendar(e, popRef)}
          onClick={() => (open ? close() : openFromKeyboard())}
        >
          <Calendar size={16} strokeWidth={1.9} />
        </button>
      </div>
      {showReason && (
        <RejectionReason
          id={reasonId}
          text={rejection.reason}
          announce={errorAnnounce !== false}
          attrs={slot(DATE_RANGE_PICKER_SLOTS, "reason", classNames, "kapi-help kapi-help--err")}
        />
      )}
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

      <DatePopover
        open={open && !disabled && !readOnly}
        fieldRef={fieldRef}
        popRef={popRef}
        attrs={slot(DATE_RANGE_PICKER_SLOTS, "popover", classNames, "kapi-dp--range")}
        onEscape={() => {
          close();
          returnFocus();
        }}
        onTabOut={close}
      >
        <div {...slot(DATE_RANGE_PICKER_SLOTS, "calendar", classNames)}>
          <div {...slot(DATE_RANGE_PICKER_SLOTS, "header", classNames)}>
            <button
              type="button"
              {...slot(DATE_RANGE_PICKER_SLOTS, "nav", classNames)}
              aria-label={tx.prevMonth}
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
            </button>
            <span {...slot(DATE_RANGE_PICKER_SLOTS, "title", classNames)}>{monthTitle(view, tx.months)}</span>
            <button
              type="button"
              {...slot(DATE_RANGE_PICKER_SLOTS, "nav", classNames)}
              aria-label={tx.nextMonth}
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight className="kapi-flip-rtl" size={15} strokeWidth={2.2} />
            </button>
          </div>
          <KapiCalendarGrid
            slots={{
              grid: slot(DATE_RANGE_PICKER_SLOTS, "grid", classNames),
              weekday: slot(DATE_RANGE_PICKER_SLOTS, "weekday", classNames),
              day: slot(DATE_RANGE_PICKER_SLOTS, "day", classNames)
            }}
            weekStartsOn={weekStartsOn}
            view={view}
            onViewChange={setView}
            labels={tx}
            focusTarget={draft.from}
            focusRequest={focusRequest}
            isSelected={(d) => rangeDayState(d, draft, null) !== null}
            dayClassName={(d) => {
              const state = rangeDayState(d, draft, picking ? hover : null);
              const edge = state === "start" || state === "end" || state === "single";
              return [edge && "kapi-dp__day--sel", state && `kapi-dp__day--${state}`]
                .filter(Boolean)
                .join(" ");
            }}
            onPick={pickDay}
            min={min}
            max={max}
            onDayHover={(d) => {
              if (d === null) setHover(null);
              else if (picking) setHover(d);
            }}
          />
          <div {...slot(DATE_RANGE_PICKER_SLOTS, "footer", classNames)}>
            <button
              type="button"
              {...slot(DATE_RANGE_PICKER_SLOTS, "link", classNames)}
              onClick={() => {
                commit(EMPTY_RANGE);
                setOpen(false);
              }}
            >
              {tx.clear}
            </button>
            <span {...slot(DATE_RANGE_PICKER_SLOTS, "hint", classNames)} aria-live="polite">
              {picking ? tx.pickEnd : tx.pickStart}
            </span>
          </div>
          {openDay && (
            <div {...slot(DATE_RANGE_PICKER_SLOTS, "openEnded", classNames)}>
              <button
                type="button"
                {...slot(DATE_RANGE_PICKER_SLOTS, "link", classNames)}
                onClick={() => confirmOpen({ from: openDay, to: null })}
              >
                {tx.openEnd}
              </button>
              <button
                type="button"
                {...slot(DATE_RANGE_PICKER_SLOTS, "link", classNames)}
                onClick={() => confirmOpen({ from: null, to: openDay })}
              >
                {tx.openStart}
              </button>
            </div>
          )}
        </div>
      </DatePopover>
    </div>
  );
};

/** `valueType="iso"`: traduce en el borde; adentro el campo trabaja con `Date`. */
const KapiDateRangePickerIso = ({
  value,
  defaultValue,
  onChange,
  min,
  max,
  valueType: _,
  ...rest
}: KapiDateRangePickerIsoProps) => {
  const from = value?.from;
  const to = value?.to;
  const range = useMemo(() => parseIsoRange(from, to), [from, to]);
  const first = useMemo(() => parseIsoDate(min) ?? undefined, [min]);
  const last = useMemo(() => parseIsoDate(max) ?? undefined, [max]);
  return (
    <KapiDateRangePickerBase
      {...rest}
      value={value === undefined ? undefined : range}
      defaultValue={defaultValue && parseIsoRange(defaultValue.from, defaultValue.to)}
      onChange={onChange && ((next) => onChange(formatIsoRange(next)))}
      min={first}
      max={last}
    />
  );
};

/** Con `valueType="iso"` habla en texto; sin ella, en `Date`. La última firma es la que lee `ComponentProps`. */
export interface KapiDateRangePickerComponent {
  (props: KapiDateRangePickerIsoProps): ReactNode;
  (props: KapiDateRangePickerProps): ReactNode;
}

/**
 * Rango de fechas propio (sin librería), con el mismo look que `KapiDatePicker`. En el calendario, el
 * primer click marca el inicio y el segundo el fin (en cualquier orden; el hover previsualiza). También
 * se puede tipear `dd/mm/aaaa – dd/mm/aaaa` (se parsea al salir del campo).
 *
 * LAS DOS PUNTAS SON INDEPENDIENTES: emite el rango completo, una sola punta («desde el 10 en
 * adelante», «hasta el 10») o vacío. Exigir las dos es VALIDACIÓN y la hace la app, que la anuncia
 * con `required` e `invalid` (propios o del `KapiField`), igual que en cualquier otro campo; el control reporta
 * lo que la persona expresó y nunca lo descarta por su cuenta.
 *
 * Una punta sola se emite siempre por una acción EXPLÍCITA —los dos botones del pie, o el separador
 * tipeado—, porque un primer click no puede saber si querés una punta o dos. Por eso son dos
 * botones y no uno, y por eso cerrar con un borrador a medias restaura el último rango: ahí la
 * persona no dijo cuál de las dos puntas dejaba abierta. Teclado igual que
 * `KapiDatePicker` (grilla compartida `KapiCalendarGrid`): Enter/Espacio marcan cada punta.
 * Con `label` o `icon` el campo se dibuja como el chip de `KapiDropdown` (la misma clase
 * `.kapi-filterchip`), para una fila de filtros que mezcle los dos.
 */
export const KapiDateRangePicker: KapiDateRangePickerComponent = (
  props: KapiDateRangePickerProps | KapiDateRangePickerIsoProps
) =>
  props.valueType === "iso" ? <KapiDateRangePickerIso {...props} /> : <KapiDateRangePickerBase {...props} />;
