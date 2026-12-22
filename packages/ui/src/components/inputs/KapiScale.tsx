import type { KapiClassNames } from "../slotCatalog";
import { useId, type FocusEvent, type HTMLAttributes, type ReactNode, type Ref } from "react";
import "./KapiScale.css";
import { useOwnField } from "./ownField";
import { fieldControlProps, joinIds, type KapiFieldHelpPosition } from "./fieldLogic";
import { KapiField } from "./KapiField";
import { hasPointLabels, resolveScalePoints } from "./surveyScaleLogic";
import { SURVEY_SCALE_SLOTS } from "./surveyScaleSlots";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { slot } from "../slotsLogic";
import type { KapiSize } from "../scaleLogic";

/** Un punto de `KapiScale`: su valor y, opcionalmente, el rótulo que se ve con él. */
export type KapiScalePoint<V extends string | number = number> = {
  /** Valor que entrega `onChange` y que viaja con el formulario (`String(value)`). */
  value: V;
  /** Rótulo del punto («De acuerdo»). Sin él, el punto muestra su valor. */
  label?: ReactNode | undefined;
};

/** Partes de `KapiScale` que acepta `classNames`. */
export type KapiScaleClassNames = KapiClassNames<"scale">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al `radiogroup`; el rol es propio. */
export type KapiScaleProps<V extends string | number = number> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue" | "role" | "onBlur"
> & {
  /**
   * Puntos de la escala, en orden. Con un `label` en alguno (escala de acuerdo) cada punto muestra su
   * rótulo y, en angosto, la escala pasa a lista vertical. Sin `points` se arman de `min` a `max`.
   */
  points?: readonly KapiScalePoint<V>[] | undefined;
  /** Primer valor del rango cuando no hay `points` (0 para NPS). @default 1 */
  min?: number | undefined;
  /** Último valor del rango cuando no hay `points` (10 para NPS). @default 5 */
  max?: number | undefined;
  /** Rótulo del extremo inicial («Nada probable», o el primer adjetivo del diferencial semántico). */
  startLabel?: ReactNode | undefined;
  /** Rótulo del extremo final («Muy probable», o el adjetivo opuesto). */
  endLabel?: ReactNode | undefined;
  /** Valor elegido; `null` es «sin responder». Con él la escala es controlada. */
  value?: NoInfer<V> | null | undefined;
  /** Valor inicial sin controlar (sin `value`). Sin él arranca sin responder. */
  defaultValue?: NoInfer<V> | null | undefined;
  /** Se llama con el valor del punto elegido. */
  onChange?: ((value: NoInfer<V>) => void) | undefined;
  /**
   * Nombre de los radios para formularios nativos: se envía el valor elegido. Sin él se usa uno
   * automático, que agrupa los radios (y también viaja si la escala está dentro de un `<form>`).
   */
  name?: string | undefined;
  /** Se dispara cuando el foco sale de la escala entera (moverse entre puntos no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /** Deshabilita todos los puntos. */
  disabled?: boolean | undefined;
  /** Marca la escala inválida (`aria-invalid`). Sin la prop, la toma del `KapiField` que la envuelve. */
  invalid?: boolean | undefined;
  /** Marca la escala obligatoria (`aria-required` y `required` en los radios). Sin la prop, del `KapiField`. */
  required?: boolean | undefined;
  /** Etiqueta del campo: con `label` o `help` la escala se envuelve en un `KapiField`, como `KapiInput`. */
  label?: ReactNode | undefined;
  /** Ayuda bajo la escala (la envuelve en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo la escala, `above` entre la etiqueta y la escala. El mensaje de
   * `error` queda siempre abajo.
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
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid`.
   */
  error?: ReactNode | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"` ni región viva: sigue atado a la escala
   * por `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /**
   * Cuándo la escala pasa a lista vertical en un ancho angosto: `auto` sólo con rótulo por punto (sin
   * él queda siempre en una fila); `narrow` también sin rótulos, para que un 0–10 no quede en cajas
   * mínimas en un contenedor angosto; `wrap` deja las cajas pero, en angosto, las reparte en filas de
   * cajas del tamaño de un objetivo táctil (un 0–10 entra en dos filas en un teléfono, en vez de once
   * barras). Con `narrow` y `wrap` la escala ocupa el ancho de su contenedor.
   * @default "auto"
   */
  stack?: "auto" | "narrow" | "wrap" | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al `radiogroup`. */
  fieldClassName?: string | undefined;
  /** Clases por parte: `classNames={{ mark: "mi-caja" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiScaleClassNames | undefined;
  /** Ref al `radiogroup`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Escala de respuesta única para encuestas: NPS (0–10 con rótulos en los extremos), escala de acuerdo
 * (5 o 7 puntos con rótulo por punto) y diferencial semántico (dos adjetivos opuestos en los extremos).
 *
 * Son radios nativos dentro de un `radiogroup`: las flechas mueven y eligen, igual que un grupo de
 * radios. Todos los puntos se ven iguales y sólo el elegido se pinta con el primario: los tramos de un
 * NPS son un dato de quien analiza, nunca un color que sesgue a quien responde.
 * Con rótulo por punto, cuando la escala no entra a lo ancho pasa a lista vertical (por el ancho de la
 * propia escala, no de la ventana); sin rótulos lo hace sólo con `stack="narrow"`, o reparte sus cajas en
 * filas con `stack="wrap"`. Dentro de un `KapiField` toma id, nombre, ayuda, `aria-invalid` y
 * `aria-required`.
 */
export const KapiScale = <V extends string | number = number>({
  points: pointsProp,
  min = 1,
  max = 5,
  startLabel,
  endLabel,
  value: valueProp,
  defaultValue,
  onChange,
  name,
  onBlur,
  disabled = false,
  invalid,
  required,
  label,
  help,
  helpPosition,
  labelSize,
  error,
  errorAnnounce,
  stack = "auto",
  fieldClassName,
  className,
  classNames,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  id,
  ref,
  ...rest
}: KapiScaleProps<V>) => {
  const own = useOwnField({ id, label, help, error, required, invalid, fieldClassName });
  const a11y = fieldControlProps(own.field, {
    id,
    describedBy,
    invalid,
    required,
    labelable: false,
    ariaLabel
  });
  const [value, setValue, , resetValue] = useControllableState<V | null, V>(
    valueProp,
    defaultValue ?? null,
    onChange
  );
  const rootRef = useMergedRefs<HTMLDivElement>(ref, useFormReset(resetValue));
  const autoName = useId();
  const groupName = name ?? autoName;
  const startId = `${autoName}-start`;
  const endId = `${autoName}-end`;
  // Cast once at the edge: without `points` the values are the numbers of the range.
  const points = resolveScalePoints(pointsProp, min, max) as readonly KapiScalePoint<V>[];
  const labelled = hasPointLabels(points);
  const hasStart = startLabel != null && startLabel !== false;
  const hasEnd = endLabel != null && endLabel !== false;
  const last = points.length - 1;

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur?.(e);
  };

  const control = (
    <div
      {...rest}
      {...a11y}
      ref={rootRef}
      {...slot(
        SURVEY_SCALE_SLOTS,
        "root",
        classNames,
        labelled ? "kapi-scale--points" : "kapi-scale--compact",
        !labelled && stack === "narrow" && "kapi-scale--stack",
        !labelled && stack === "wrap" && "kapi-scale--wrap",
        className
      )}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      onBlur={handleBlur}
    >
      <div {...slot(SURVEY_SCALE_SLOTS, "list", classNames)}>
        {points.map((point, index) => {
          const text = point.label ?? String(point.value);
          return (
            <label key={String(point.value)} {...slot(SURVEY_SCALE_SLOTS, "point", classNames)}>
              <input
                {...slot(SURVEY_SCALE_SLOTS, "input", classNames)}
                type="radio"
                name={groupName}
                value={String(point.value)}
                checked={value === point.value}
                disabled={disabled || undefined}
                required={a11y["aria-required"]}
                aria-describedby={joinIds(
                  index === 0 && hasStart && startId,
                  index === last && hasEnd && endId
                )}
                onChange={() => setValue(point.value)}
              />
              <span {...slot(SURVEY_SCALE_SLOTS, "mark", classNames)} aria-hidden={labelled || undefined}>
                {labelled ? null : text}
              </span>
              {labelled && <span {...slot(SURVEY_SCALE_SLOTS, "text", classNames)}>{text}</span>}
            </label>
          );
        })}
      </div>
      {(hasStart || hasEnd) && (
        <div {...slot(SURVEY_SCALE_SLOTS, "ends", classNames)}>
          {hasStart && (
            <span id={startId} {...slot(SURVEY_SCALE_SLOTS, "start", classNames)}>
              {startLabel}
            </span>
          )}
          {hasEnd && (
            <span id={endId} {...slot(SURVEY_SCALE_SLOTS, "end", classNames)}>
              {endLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );

  /* Same field as `own.wrap` would build (ids, label, help and state come from the same props), drawn
     here because `helpPosition` and `errorAnnounce` are props of the field, not of the control. */
  return own.wraps ? (
    <KapiField
      label={label}
      htmlFor={own.controlId}
      required={required}
      help={help}
      helpPosition={helpPosition}
      labelSize={labelSize}
      error={error}
      errorAnnounce={errorAnnounce}
      invalid={invalid}
      className={fieldClassName}
    >
      {control}
    </KapiField>
  ) : (
    control
  );
};
