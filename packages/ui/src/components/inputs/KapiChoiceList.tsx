import type { KapiClassNames } from "../slotCatalog";
import {
  useEffect,
  useId,
  useRef,
  type FieldsetHTMLAttributes,
  type FocusEvent,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import { CHOICE_LIST_SLOTS } from "./choiceListSlots";
import {
  KAPI_CHOICE_OTHER,
  choiceLimitReached,
  toggleChoice,
  type KapiChoiceOtherId
} from "./choiceListLogic";
import {
  assignRef,
  focusLeaves,
  joinIds,
  resolveFieldMessage,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import { present } from "./inputLogic";
import { fieldMessages, helpClasses } from "./KapiField";
import { KapiCheckCard } from "./KapiCheckCard";
import { KapiFieldset } from "./KapiFieldset";
import { KapiInput } from "./KapiInput";
import "./KapiChoiceList.css";
import type { KapiSize } from "../scaleLogic";

export { KAPI_CHOICE_OTHER };
export type { KapiChoiceOtherId };

/** Textos de `KapiChoiceList` (clave `choiceList`). */
export type KapiChoiceListLabels = {
  /** Rótulo de la opción «Otro» cuando `other` no trae uno propio. */
  other: string;
  /** Línea de ayuda con el máximo de elecciones (`max`). */
  max: (max: number) => string;
};

export const DEFAULT_CHOICE_LIST_LABELS: KapiChoiceListLabels = {
  other: "Otro",
  max: (max) => `Elige hasta ${max}`
};

/** Partes de `KapiChoiceList` que acepta `classNames`. */
export type KapiChoiceListClassNames = KapiClassNames<"choiceList">;

/** Imagen de una opción: va arriba del texto, dentro de la tarjeta, con proporción fija. */
export type KapiChoiceListImage = {
  /** URL de la imagen. */
  src: string;
  /** Texto alternativo: obligatorio, nombra la opción junto con su rótulo. */
  alt: string;
};

/** Una opción de `KapiChoiceList`. */
export type KapiChoiceListOption<Id extends string = string> = {
  /** Id de la opción: es lo que viaja en `value`. */
  id: Id;
  /** Título de la tarjeta. */
  label: ReactNode;
  /** Detalle bajo el título. */
  description?: ReactNode;
  /** Imagen arriba del texto, con su `alt` obligatorio. */
  image?: KapiChoiceListImage | undefined;
  /** Opción no elegible. */
  disabled?: boolean | undefined;
};

/** Valor de una opción en `value`: el id de una opción o `KAPI_CHOICE_OTHER`. */
export type KapiChoiceListValue<Id extends string = string> = Id | KapiChoiceOtherId;

/** La opción «Otro»: `true` con el rótulo por defecto, o un objeto con rótulo y placeholder propios. */
export type KapiChoiceListOther = {
  /** Rótulo de la opción. @default labels.other ("Otro") */
  label?: ReactNode;
  /** Placeholder del campo de texto. */
  placeholder?: string | undefined;
  /** Etiqueta visible del campo de texto. Sin ella el campo se nombra con el rótulo de la opción, sin etiqueta a la vista. */
  fieldLabel?: ReactNode | undefined;
  /** Máximo de caracteres del campo de texto. */
  maxLength?: number | undefined;
};

/** Elección única (`multiple` omitido o `false`). */
export type KapiChoiceListSingleProps<Id extends string = string> = {
  /** Elección única (radios) u omitido. */
  multiple?: false | undefined;
  /** Controlado: el id elegido, o `null` sin elección. */
  value?: NoInfer<Id> | KapiChoiceOtherId | null | undefined;
  /** No controlado: el id elegido al empezar. */
  defaultValue?: NoInfer<Id> | KapiChoiceOtherId | null | undefined;
  /** Recibe el id elegido. */
  onChange?: ((value: KapiChoiceListValue<Id> | null) => void) | undefined;
  /** Sólo con `multiple`. */
  min?: undefined;
  /** Sólo con `multiple`. */
  max?: undefined;
  /** Sólo con `multiple`. */
  maxBehavior?: undefined;
};

/** Elección múltiple (`multiple`). */
export type KapiChoiceListMultiProps<Id extends string = string> = {
  /** Elección múltiple (checkboxes). */
  multiple: true;
  /** Controlado: los ids elegidos, en el orden en que se eligieron. */
  value?: readonly (NoInfer<Id> | KapiChoiceOtherId)[] | undefined;
  /** No controlado: los ids elegidos al empezar. */
  defaultValue?: readonly (NoInfer<Id> | KapiChoiceOtherId)[] | undefined;
  /** Recibe la elección completa. */
  onChange?: ((value: KapiChoiceListValue<Id>[]) => void) | undefined;
  /**
   * Mínimo de elecciones. No se impone al elegir: lo valida `validateChoice`, que devuelve el motivo
   * (`too-few`) para que la app muestre el error.
   */
  min?: number | undefined;
  /** Máximo de elecciones: al llegar, las demás opciones quedan deshabilitadas y una línea lo dice. */
  max?: number | undefined;
  /**
   * Qué hace el control con `max`: `block` deshabilita las demás opciones al llegar y agrega la línea
   * «Elige hasta N»; `allow` no bloquea ni agrega la línea, y la validación queda en la app
   * (`validateChoice` sigue devolviendo `too-many`).
   * @default "block"
   */
  maxBehavior?: "block" | "allow" | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<fieldset>`. */
export type KapiChoiceListBaseProps<Id extends string = string> = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "onChange" | "defaultValue" | "name" | "disabled" | "onBlur"
> & {
  /** Opciones, en orden. */
  options: readonly KapiChoiceListOption<Id>[];
  /** Suma la opción «Otro» al final, con un campo de texto que aparece al elegirla. */
  other?: boolean | KapiChoiceListOther | undefined;
  /** Controlado: el texto de «Otro». */
  otherText?: string | undefined;
  /** No controlado: el texto inicial de «Otro». */
  defaultOtherText?: string | undefined;
  /** Recibe el texto de «Otro» en cada cambio. */
  onOtherTextChange?: ((text: string) => void) | undefined;
  /** Nombre para formularios nativos: cada opción envía su `id` con este nombre y el texto de «Otro» va como `<name>-other`. */
  name?: string | undefined;
  /** Deshabilita el grupo entero (cada opción también acepta `disabled`). */
  disabled?: boolean | undefined;
  /** Marca las opciones inválidas (`aria-invalid`). */
  invalid?: boolean | undefined;
  /** Pregunta obligatoria: asterisco en la leyenda y `required` en los radios. */
  required?: boolean | undefined;
  /** Leyenda del grupo (`<legend>`). */
  label?: ReactNode | undefined;
  /** Ayuda bajo las opciones. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo las opciones, `above` entre la leyenda y las opciones. El mensaje
   * de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la leyenda (la pregunta), en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Un error que React no pinta (`true`, `""`, `null`) no marca nada.
   */
  error?: ReactNode | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"` ni región viva: sigue atado al grupo por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Columnas de tarjetas; a ancho angosto bajan a una. @default 1 */
  columns?: 1 | 2 | 3 | undefined;
  /** Se llama cuando el foco sale del grupo entero (moverse entre opciones no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLFieldSetElement>) => void) | undefined;
  /** Textos propios (`other`, `max`); se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiChoiceListLabels> | undefined;
  /** Clases por parte: `classNames={{ option: "mi-celda" }}`. Se suman a las propias. */
  classNames?: KapiChoiceListClassNames | undefined;
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
};

/** Props de `KapiChoiceList`. El tipo de `value` / `onChange` depende de `multiple`. */
export type KapiChoiceListProps<Id extends string = string> = KapiChoiceListBaseProps<Id> &
  (KapiChoiceListSingleProps<Id> | KapiChoiceListMultiProps<Id>);

type Stored = string | null | readonly string[];

const asList = (value: Stored): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;

/**
 * Elección única o múltiple en tarjetas tocables (`KapiCheckCard`), dentro de un `<fieldset>` con
 * leyenda. Con `other` suma «Otro» y su campo de texto; con `multiple` acepta `min`/`max`; cada
 * opción puede llevar una imagen con `alt`. La validación (`required`, `min`, «Otro» vacío) la
 * resuelve `validateChoice`: el control no bloquea al elegir, salvo el máximo (y ni eso con
 * `maxBehavior="allow"`).
 */
export const KapiChoiceList = <Id extends string = string>(props: KapiChoiceListProps<Id>) => {
  const {
    options,
    multiple = false,
    value: valueProp,
    defaultValue,
    onChange,
    min: _min,
    max,
    maxBehavior = "block",
    other,
    otherText: otherTextProp,
    defaultOtherText,
    onOtherTextChange,
    name,
    disabled = false,
    invalid,
    required = false,
    label,
    help,
    helpPosition,
    labelSize,
    error,
    errorAnnounce,
    columns = 1,
    onBlur,
    labels,
    className,
    classNames,
    ref,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const tx = useLabels("choiceList", DEFAULT_CHOICE_LIST_LABELS, labels);
  const baseId = useId();
  const [value, setValue, , resetValue] = useControllableState<Stored>(
    valueProp,
    () => defaultValue ?? (multiple ? [] : null),
    onChange as ((next: Stored) => void) | undefined
  );
  const [otherText, setOtherText, , resetOtherText] = useControllableState<string>(
    otherTextProp,
    defaultOtherText ?? "",
    onOtherTextChange
  );
  const formResetRef = useFormReset(() => {
    resetValue();
    resetOtherText();
  });

  const chosen = asList(value);
  // With `maxBehavior="allow"` the control ignores the limit: the app validates it.
  const enforcedMax = maxBehavior === "allow" ? undefined : max;
  const atMax = multiple && choiceLimitReached(chosen.length, enforcedMax);
  const otherChosen = other !== undefined && other !== false && chosen.includes(KAPI_CHOICE_OTHER);

  // Foco al campo de «Otro» sólo cuando lo eligió la persona, no al montar con un valor inicial.
  const otherInputRef = useRef<HTMLInputElement>(null);
  const focusOther = useRef(false);
  useEffect(() => {
    const wanted = focusOther.current;
    focusOther.current = false;
    if (wanted && otherChosen) otherInputRef.current?.focus();
  });

  const choose = (id: string) => {
    if (!multiple) {
      if (id === KAPI_CHOICE_OTHER) focusOther.current = true;
      setValue(id);
      return;
    }
    const next = toggleChoice(chosen, id, enforcedMax);
    if (next === chosen) return;
    if (id === KAPI_CHOICE_OTHER && next.includes(id)) focusOther.current = true;
    setValue(next as string[]);
  };

  const {
    message,
    description,
    invalid: resolvedInvalid,
    status
  } = resolveFieldMessage(error, help, invalid, undefined);
  const helpId = present(message) ? `${baseId}-help` : undefined;
  const descriptionId = present(description) ? `${baseId}-desc` : undefined;
  const hintId = multiple && enforcedMax !== undefined ? `${baseId}-hint` : undefined;
  // Los radios se agrupan por `name` (flechas, un solo tab stop): sin `name` se usa uno propio.
  const groupName = name ?? (multiple ? undefined : `${baseId}-choice`);
  const { above, below } = fieldMessages({
    message,
    description,
    status,
    helpId,
    descriptionId,
    hasError: present(error),
    helpPosition,
    errorAnnounce
  });

  const otherConfig = typeof other === "object" ? other : {};
  const otherLabel = otherConfig.label === undefined ? tx.other : otherConfig.label;
  /* El campo se nombra con `aria-label` y no con `aria-labelledby`, porque `KapiInput` pisa ese
     atributo con el de su campo. Con un rótulo que no es texto, toma el texto por defecto. */
  const otherName = typeof otherLabel === "string" ? otherLabel : tx.other;
  const entries: readonly KapiChoiceListOption<string>[] =
    other === undefined || other === false
      ? options
      : [...options, { id: KAPI_CHOICE_OTHER, label: otherLabel }];

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (focusLeaves(event.relatedTarget, event.currentTarget)) onBlur?.(event);
  };

  return (
    <KapiFieldset
      {...rest}
      labelSize={labelSize}
      {...slot(
        CHOICE_LIST_SLOTS,
        "root",
        classNames,
        columns > 1 && `kapi-choicelist--cols-${columns}`,
        className
      )}
      ref={(node: HTMLFieldSetElement | null) => {
        formResetRef(node);
        assignRef(ref, node);
      }}
      disabled={disabled}
      aria-describedby={joinIds(describedBy, hintId, descriptionId, helpId)}
      onBlur={handleBlur}
      legend={label}
      required={required}
    >
      {above}
      <div {...slot(CHOICE_LIST_SLOTS, "options", classNames)}>
        {entries.map((option) => {
          const on = chosen.includes(option.id);
          const blocked = atMax && !on;
          const isOther = option.id === KAPI_CHOICE_OTHER;
          return (
            <div key={option.id} {...slot(CHOICE_LIST_SLOTS, "option", classNames)}>
              <KapiCheckCard
                type={multiple ? "checkbox" : "radio"}
                {...(groupName === undefined ? {} : { name: groupName })}
                value={option.id}
                checked={on}
                label={
                  <>
                    {option.image && (
                      <span {...slot(CHOICE_LIST_SLOTS, "media", classNames)}>
                        <img src={option.image.src} alt={option.image.alt} />
                      </span>
                    )}
                    {option.label}
                  </>
                }
                description={option.description}
                disabled={disabled || option.disabled === true}
                invalid={resolvedInvalid}
                required={!multiple && required}
                aria-disabled={blocked || undefined}
                onChange={() => choose(option.id)}
              />
              {isOther && on && (
                <div {...slot(CHOICE_LIST_SLOTS, "other", classNames)}>
                  <KapiInput
                    ref={otherInputRef}
                    {...(present(otherConfig.fieldLabel)
                      ? { label: otherConfig.fieldLabel }
                      : { "aria-label": otherName })}
                    {...(otherConfig.maxLength === undefined ? {} : { maxLength: otherConfig.maxLength })}
                    {...(name === undefined ? {} : { name: `${name}-other` })}
                    value={otherText}
                    onChange={(event) => setOtherText(event.target.value)}
                    disabled={disabled}
                    {...(otherConfig.placeholder === undefined
                      ? {}
                      : { placeholder: otherConfig.placeholder })}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {hintId !== undefined && enforcedMax !== undefined && (
        <span id={hintId} {...slot(CHOICE_LIST_SLOTS, "hint", classNames, helpClasses(undefined))}>
          {tx.max(enforcedMax)}
        </span>
      )}
      {below}
    </KapiFieldset>
  );
};
