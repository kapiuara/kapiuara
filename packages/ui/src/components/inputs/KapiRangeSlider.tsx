import {
  useId,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
  type Ref
} from "react";
import { directionOf } from "../../hooks/directionLogic";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useFormReset } from "../../hooks/useFormReset";
import { useToneLook } from "../../hooks/useToneFamilies";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiFamilyTone } from "../tone";
import { fieldControlProps, resolveReadOnly, type KapiFieldHelpPosition } from "./fieldLogic";
import { sliderClasses, type KapiSliderTone } from "./KapiSlider";
import "./KapiSlider.css";
import "./KapiRangeSlider.css";
import { useOwnField } from "./ownField";
import {
  fractionOf,
  moveThumb,
  nearestThumb,
  normalizeRange,
  valueAtOffset,
  sameRange,
  type KapiNumberRange,
  type RangeThumb
} from "./rangeSliderLogic";
import { RANGE_SLIDER_SLOTS } from "./rangeSliderSlots";
import { SliderEnds, SliderMarks, type SliderPart } from "./SliderParts";
import { sliderMarks } from "./sliderLogic";

export type { KapiNumberRange };

export type KapiRangeSliderLabels = {
  /** Nombre del pulgar de inicio. */
  from: string;
  /** Nombre del pulgar de fin. */
  to: string;
  /** El rango en palabras, para `showValue`. Recibe los dos valores ya con formato. */
  range: (from: string, to: string) => string;
};

export const DEFAULT_RANGE_SLIDER_LABELS: KapiRangeSliderLabels = {
  from: "Desde",
  to: "Hasta",
  range: (from, to) => `${from} a ${to}`
};

/** Partes de `KapiRangeSlider` que acepta `classNames`. */
export type KapiRangeSliderClassNames = KapiClassNames<"rangeSlider">;

export type KapiRangeSliderProps = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> & {
  /** Rango actual, `[desde, hasta]`; con él, el control es controlado. */
  value?: KapiNumberRange | undefined;
  /** Rango inicial sin controlar. Sin ninguno de los dos arranca entero: `[min, max]`. */
  defaultValue?: KapiNumberRange | undefined;
  /** Se llama con el rango nuevo mientras se mueve un pulgar. */
  onChange?: ((value: KapiNumberRange) => void) | undefined;
  /** Se llama al soltar el pulgar, o con cada tecla: el momento de pedirle los datos a la API. */
  onChangeEnd?: ((value: KapiNumberRange) => void) | undefined;
  /**
   * Mínimo que se puede elegir.
   * @default 0
   */
  min?: number | undefined;
  /**
   * Máximo que se puede elegir.
   * @default 100
   */
  max?: number | undefined;
  /**
   * Paso entre valores: `step={10}` lo mueve de 10 en 10.
   * @default 1
   */
  step?: number | undefined;
  /** Marcas con su número bajo la pista: `true`, una por `step`; un número, una cada tanto. */
  marks?: boolean | number | undefined;
  /** Color del tramo elegido y de los pulgares. */
  tone?: KapiSliderTone | KapiFamilyTone | undefined;
  /** Etiqueta arriba, en la misma fila que `showValue`. Nombra al grupo de los dos pulgares. */
  label?: ReactNode | undefined;
  /** Ayuda bajo el control (lo envuelve en un `KapiField` sin etiqueta). */
  help?: ReactNode | undefined;
  /** El motivo por el que el campo está mal: reemplaza a `help` y lo marca inválido. */
  error?: ReactNode | undefined;
  /** Muestra el rango elegido a la derecha de la etiqueta. */
  showValue?: boolean | undefined;
  /** Cómo se escribe cada valor (`(v) => `$ ${v}``): en `showValue`, en las marcas y al anunciarlo. */
  formatValue?: ((value: number) => string) | undefined;
  /** Texto bajo el inicio de la pista. */
  startLabel?: ReactNode | undefined;
  /** Texto bajo el fin de la pista. */
  endLabel?: ReactNode | undefined;
  /** Deshabilita los dos pulgares. */
  disabled?: boolean | undefined;
  /** Solo lectura: se enfoca y se lee, pero no se mueve. Sin la prop, lo toma del `KapiField`. */
  readOnly?: boolean | undefined;
  /** Marca el control inválido. Sin la prop, lo toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Nombre para formularios nativos: van dos campos, `name.from` y `name.to`. */
  name?: string | undefined;
  /** Textos fijos (claves `from`, `to` y `range`). */
  labels?: KapiLabelsOverride<KapiRangeSliderLabels> | undefined;
  /**
   * Dónde va la ayuda del campo propio: bajo el control o entre la etiqueta y el control.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Con `false` el mensaje de `error` no lleva `role="alert"`: para un formulario con `KapiErrorSummary`.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Clases por parte. Se suman a las propias, no las reemplazan. */
  classNames?: KapiRangeSliderClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Deslizador de dos pulgares para elegir un rango «desde–hasta». Tocar cualquier punto de la pista lleva
 * ahí al pulgar más cercano, y se puede seguir arrastrando. Cada pulgar es un rango nativo: flechas, Inicio
 * y Fin andan solos, y el lector de pantalla los anuncia como «Desde» y «Hasta». No se cruzan.
 */
export const KapiRangeSlider = ({
  value: valueProp,
  defaultValue,
  onChange,
  onChangeEnd,
  min = 0,
  max = 100,
  step = 1,
  marks,
  tone,
  label,
  help,
  error,
  showValue = false,
  formatValue,
  startLabel,
  endLabel,
  disabled = false,
  readOnly: readOnlyProp,
  invalid,
  name,
  labels,
  helpPosition,
  errorAnnounce,
  className,
  classNames,
  style,
  id,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...rest
}: KapiRangeSliderProps) => {
  const tx = useLabels("rangeSlider", DEFAULT_RANGE_SLIDER_LABELS, labels);
  const own = useOwnField({ id, help, error, invalid, readOnly: readOnlyProp, helpPosition, errorAnnounce });
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const baseId = useId();
  const range = { min, max, step };
  const [stored, setStored, , reset] = useControllableState<KapiNumberRange>(
    valueProp,
    defaultValue ?? [min, max],
    onChange
  );
  const rootRef = useMergedRefs<HTMLDivElement>(ref, useFormReset(reset));
  const value = normalizeRange(stored, range);
  const family = useToneLook("KapiRangeSlider", tone);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  /* El arrastre en curso: qué pulgar (`null` si los dos están juntos y todavía no se movió) y hasta dónde va. */
  const drag = useRef<{
    thumb: RangeThumb | null;
    value: KapiNumberRange;
    start: KapiNumberRange;
    pointerId: number;
  } | null>(null);
  const editable = !disabled && !readOnly;
  const labelId = `${baseId}-label`;
  const a11y = fieldControlProps(own.field, {
    id,
    describedBy,
    invalid
  });
  const nameId = labelledBy ?? (label != null ? labelId : own.outer?.labelId);
  const text = (v: number) => (formatValue ? formatValue(v) : String(v));
  const part: SliderPart = (name, ...extra) => slot(RANGE_SLIDER_SLOTS, name, classNames, ...extra);
  const describedByIds =
    [a11y["aria-describedby"], startLabel != null && `${baseId}-start`, endLabel != null && `${baseId}-end`]
      .filter(Boolean)
      .join(" ") || undefined;

  const change = (next: KapiNumberRange, from: KapiNumberRange): boolean => {
    if (sameRange(next, from)) return false;
    setStored(next);
    return true;
  };

  const pointerTo = (e: PointerEvent<HTMLDivElement>) => {
    const now = drag.current;
    if (!editable || now?.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const offset = directionOf(e.currentTarget) === "rtl" ? rect.right - e.clientX : e.clientX - rect.left;
    const at = valueAtOffset(offset, rect.width, range);
    if (now.thumb === null) {
      now.thumb = nearestThumb(now.value, at);
      if (now.thumb === null) {
        // Juntos y sin moverse todavía: el foco va al que tiene lugar para moverse, así siguen las flechas.
        inputs.current[now.value[1] < max ? 1 : 0]?.focus({ preventScroll: true });
        return;
      }
    }
    inputs.current[now.thumb]?.focus({ preventScroll: true });
    const next = moveThumb(now.value, now.thumb, at);
    change(next, now.value);
    now.value = next;
  };
  /** Termina el arrastre de ese puntero; otro dedo apoyado en la pista no cuenta. */
  const finish = (e: PointerEvent<HTMLDivElement>) => {
    const now = drag.current;
    if (now?.pointerId !== e.pointerId) return null;
    drag.current = null;
    return now;
  };
  const release = (e: PointerEvent<HTMLDivElement>) => {
    const now = finish(e);
    if (now !== null && !sameRange(now.value, now.start)) onChangeEnd?.(now.value);
  };
  /* El dedo venía a desplazar la página y pasó por encima: el navegador se queda con el gesto y el rango
     vuelve a como estaba. */
  const cancel = (e: PointerEvent<HTMLDivElement>) => {
    const now = finish(e);
    if (now !== null) change(now.start, now.value);
  };

  const thumb = (index: RangeThumb) => (
    <input
      key={index}
      ref={(el) => {
        inputs.current[index] = el;
      }}
      type="range"
      {...slot(RANGE_SLIDER_SLOTS, "input", classNames)}
      name={name === undefined ? undefined : `${name}.${index === 0 ? "from" : "to"}`}
      min={min}
      max={max}
      step={step}
      value={value[index]}
      disabled={disabled}
      aria-label={index === 0 ? tx.from : tx.to}
      aria-valuetext={formatValue ? formatValue(value[index]) : undefined}
      aria-readonly={readOnly || undefined}
      aria-invalid={a11y["aria-invalid"]}
      // Teclado y lector de pantalla; el puntero lo atiende la pista.
      onChange={(e) => {
        if (!editable) return;
        const next = moveThumb(value, index, Number(e.target.value));
        if (change(next, value)) onChangeEnd?.(next);
      }}
    />
  );

  return own.wrap(
    <div
      {...rest}
      ref={rootRef}
      id={a11y.id}
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel === undefined ? nameId : undefined}
      aria-describedby={describedByIds}
      className={sliderClasses({ tone: family.tone, disabled, readOnly, className })}
      style={{ ...family.style, ...style }}
    >
      {(label != null || showValue) && (
        <div {...slot(RANGE_SLIDER_SLOTS, "head", classNames)}>
          {label != null && (
            <span id={labelId} {...slot(RANGE_SLIDER_SLOTS, "label", classNames)}>
              {label}
            </span>
          )}
          {showValue && (
            <output {...slot(RANGE_SLIDER_SLOTS, "value", classNames)}>
              {tx.range(text(value[0]), text(value[1]))}
            </output>
          )}
        </div>
      )}
      <div
        {...slot(RANGE_SLIDER_SLOTS, "track", classNames)}
        style={
          {
            "--kapi-slider-from": fractionOf(value[0], range),
            "--kapi-slider-to": fractionOf(value[1], range)
          } as CSSProperties
        }
        // Sin esto el clic le sacaría el foco al pulgar que se acaba de enfocar.
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!editable || e.button !== 0 || drag.current !== null) return;
          // Un `<fieldset disabled>` apaga los rangos nativos sin pasar por la prop.
          if (inputs.current[0]?.matches(":disabled")) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drag.current = { thumb: null, value, start: value, pointerId: e.pointerId };
          pointerTo(e);
        }}
        onPointerMove={pointerTo}
        onPointerUp={release}
        onPointerCancel={cancel}
      >
        {thumb(0)}
        {thumb(1)}
      </div>
      <SliderMarks
        values={sliderMarks(marks, range)}
        min={min}
        max={max}
        formatValue={formatValue}
        part={part}
      />
      <SliderEnds
        start={startLabel}
        end={endLabel}
        startId={`${baseId}-start`}
        endId={`${baseId}-end`}
        part={part}
      />
    </div>
  );
};
