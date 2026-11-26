import { useMemo } from "react";
import type { FocusEvent, HTMLAttributes, KeyboardEvent, ReactNode, Ref } from "react";
import "./inputsExtra.css";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { formatCount } from "../../hooks/numberFormatLogic";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { nextRadioIndex, segmentedToneAttr } from "./segmentedLogic";
import { joinClasses } from "../rootProps";
import { useOwnField } from "./ownField";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import { useDuplicateValueWarning, useMutedControlWarning } from "./misuseWarnings";
import { assignRef, fieldControlProps, resolveReadOnly } from "./fieldLogic";
import { resolveTone, type KapiFamilyTone, type KapiTone } from "../tone";
import { useToneLookResolver } from "../../hooks/useToneFamilies";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";

export type KapiSegmentedVariant = "text" | "icon" | "both";
/** Escala del segmentado: `sm` para barras compactas (filtros de tabla), `md` el de siempre. */
export type KapiSegmentedSize = "sm" | "md";
/** Tonos de un ítem de `KapiSegmented` (subconjunto de `KapiTone`). */
export type KapiSegmentedTone = Extract<KapiTone, "success" | "warning" | "danger" | "info">;
/** Tono de un ítem: uno del subconjunto, o una familia propia de la app (`toneFamilies`). */
export type KapiSegmentedToneName = KapiSegmentedTone | KapiFamilyTone;
/** @deprecated Usar `KapiSegmentedTone`. */
export type KapiSegmentedColor = KapiSegmentedTone;

export type KapiSegmentedItem<Id extends string | number = string> = {
  id: Id;
  label: string;
  /** Ícono (lucide-react). Se muestra en las variantes `icon` y `both`. */
  icon?: ReactNode;
  /**
   * Contador en píldora a la derecha, con los separadores de miles del locale de formato
   * (`KapiLocaleProvider`); con el default (`es`) agrupa desde cinco cifras (`14760` → «14.760»;
   * `4760` queda «4760»).
   */
  count?: number | undefined;
  /** Tono del ítem cuando está activo (en vez del primario); sin activar no se ve. */
  activeTone?: KapiSegmentedToneName | undefined;
  /** Nombre anterior de `activeTone`, deprecado. @deprecated Usar `activeTone` (mismos valores). */
  color?: KapiSegmentedToneName | undefined;
  /**
   * Estado permanente del ítem: tiñe el label y el contador **siempre**, sin tocar el fondo, para que una
   * opción que necesita atención («Demorados 41») se vea sin tener que elegirla. Si además está activa, el
   * tratamiento de `activeTone` gana.
   */
  tone?: KapiSegmentedToneName | undefined;
  /** Opción no elegible: se ve atenuada y el teclado la saltea. */
  disabled?: boolean | undefined;
};

/** Tono del ítem activo: `activeTone`, o el deprecado `color`. */
const activeToneOf = (item: {
  activeTone?: KapiSegmentedToneName | undefined;
  color?: KapiSegmentedToneName | undefined;
}): KapiSegmentedToneName | undefined => resolveTone(item.activeTone, item.color, undefined);

/** Atributos nativos (`id`, `style`, `data-*`…) van al `radiogroup`; el rol y el teclado son propios. */
export type KapiSegmentedProps<Id extends string | number = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue" | "role" | "onKeyDown"
> & {
  /** Opciones, en orden; cada una con `id`, `label` y opcionalmente `icon`. */
  items: readonly KapiSegmentedItem<Id>[];
  /** `id` de la opción seleccionada; con él, el control es controlado. */
  value?: NoInfer<Id> | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda la elección. Sin ninguno de los dos arranca en la primera opción. */
  defaultValue?: NoInfer<Id> | undefined;
  /** Se llama con el `id` de la opción elegida. */
  onChange?: ((id: Id) => void) | undefined;
  /** `text` sólo label · `icon` sólo ícono (label en tooltip) · `both` ambos. */
  variant?: KapiSegmentedVariant | undefined;
  /**
   * Name for native forms: renders an `<input type="hidden">` with the selected `id`. With `disabled` the
   * value is not submitted (like a disabled native field).
   */
  name?: string | undefined;
  /** Fires when focus leaves the group as a whole (moving between options does not count). */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /** Marks the group invalid (`aria-invalid`). Without it, taken from the wrapping `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Marks the group required (`aria-required`). Without it, taken from the wrapping `KapiField`. */
  required?: boolean | undefined;
  /** Etiqueta del campo: con `label` o `help` el grupo se envuelve en un `KapiField`, como `KapiInput`. */
  label?: ReactNode | undefined;
  /** Ayuda / mensaje de error bajo el grupo (lo envuelve en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al `radiogroup`. */
  fieldClassName?: string | undefined;
  /** Deshabilita el grupo entero (cada opción también acepta `disabled`). */
  disabled?: boolean | undefined;
  /**
   * Solo lectura: la opción elegida se enfoca y se lee, pero no cambia (`aria-readonly`). Sin la prop,
   * lo toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Escala: `sm` · `md`. @default "md" */
  size?: KapiSegmentedSize | undefined;
  /** Ref to the `radiogroup`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Segmentado: elección única (patrón WAI-ARIA radio group: `radiogroup`/`radio`, roving tabindex,
 * flechas con vuelta, Home/End; la flecha marca y enfoca). Un ítem activo con `activeTone` usa ese color (vía `data-color`).
 * En variante `icon` cada tab muestra su label en un tooltip al hover.
 * Dentro de un `KapiField` toma id, nombre (`aria-labelledby`), ayuda, `aria-invalid` y `aria-required`.
 */
export const KapiSegmented = <Id extends string | number = string>({
  items,
  value: valueProp,
  defaultValue,
  onChange,
  variant = "text",
  "aria-label": ariaLabel,
  className,
  name,
  onBlur,
  invalid,
  required,
  label,
  help,
  error,
  fieldClassName,
  disabled = false,
  readOnly: readOnlyProp,
  size = "md",
  id,
  "aria-describedby": describedBy,
  ref,
  ...rest
}: KapiSegmentedProps<Id>) => {
  const formatLocale = useKapiFormatLocale();
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid,
    readOnly: readOnlyProp,
    fieldClassName
  });
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const isDisabled = (index: number) => disabled || items[index]?.disabled === true;
  const a11y = fieldControlProps(own.field, {
    id,
    describedBy,
    invalid,
    required,
    labelable: false,
    ariaLabel
  });
  const [value, setValue, , resetValue] = useControllableState<Id | undefined>(
    valueProp,
    () => defaultValue ?? items[0]?.id,
    onChange as ((id: Id | undefined) => void) | undefined
  );
  const formResetRef = useFormReset(resetValue);

  // Aviso de desarrollo: dos opciones con el mismo `id` quedan las dos marcadas.
  const itemIds = useMemo(() => items.map((i) => i.id), [items]);
  useDuplicateValueWarning("KapiSegmented", itemIds);
  useMutedControlWarning("KapiSegmented", {
    controlled: valueProp !== undefined,
    hasOnChange: Boolean(onChange),
    readOnly,
    disabled
  });
  const activeItem = items.find((i) => i.id === value);
  /* El tono es POR ÍTEM, así que `useToneLook` —que es un hook— no sirve dentro del `map`. El
     resolver se pide una vez acá y se usa por botón, y una vez más para el indicador, que es un
     hermano de los botones y necesita los slots del ítem activo en su propio `style`. */
  const lookOf = useToneLookResolver<KapiSegmentedToneName>("KapiSegmented");
  const indicatorLook = lookOf(activeItem ? activeToneOf(activeItem) : undefined);
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: value ?? null,
    deps: [items, variant],
    findActive: (group) => group.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
  });
  const currentIndex = items.findIndex((i) => i.id === value);

  // Roving tabindex: el marcado; si no hay (o está deshabilitado), la primera opción elegible.
  const tabbableIndex =
    currentIndex >= 0 && !isDisabled(currentIndex) ? currentIndex : items.findIndex((_, i) => !isDisabled(i));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const next = nextRadioIndex(items.length, currentIndex, logicalKeyOf(e), isDisabled);
    const target = next === undefined ? undefined : items[next];
    if (next === undefined || !target) return;
    e.preventDefault();
    setValue(target.id);
    containerRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur?.(e);
  };

  return own.wrap(
    <div
      {...rest}
      {...a11y}
      ref={(node) => {
        containerRef.current = node;
        formResetRef(node);
        assignRef(ref, node);
      }}
      className={joinClasses(
        "kapi-seg",
        size === "sm" && "kapi-seg--sm",
        readOnly && "kapi-seg--readonly",
        className
      )}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      aria-readonly={readOnly || undefined}
      onKeyDown={onKeyDown}
      onBlur={handleBlur}
    >
      <span
        ref={indicatorRef}
        className="kapi-seg__indicator"
        data-color={segmentedToneAttr(indicatorLook.tone, indicatorLook.style !== undefined)}
        style={indicatorLook.style}
        aria-hidden="true"
      />
      {items.map((it, idx) => {
        const on = value === it.id;
        const tabbable = idx === tabbableIndex;
        /* Dos tonos por ítem: `tone` tiñe siempre, `activeTone` sólo cuando está elegido y gana.
           Los dos pueden ser una familia, y las dos escribirían los MISMOS slots locales, así que
           el que manda es el que se ve: el activo si lo está, el permanente si no. */
        const toneLook = lookOf(it.tone);
        const activeLook = lookOf(activeToneOf(it));
        const itemStyle = (on && activeLook.style) || toneLook.style;
        const btn = (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={tabbable ? 0 : -1}
            aria-label={variant === "icon" ? it.label : undefined}
            className={`kapi-seg__btn${on ? " is-on" : ""}`}
            data-color={on ? segmentedToneAttr(activeLook.tone, activeLook.style !== undefined) : undefined}
            data-tone={segmentedToneAttr(toneLook.tone, toneLook.style !== undefined)}
            style={itemStyle}
            disabled={isDisabled(idx) || undefined}
            onClick={() => {
              if (!readOnly) setValue(it.id);
            }}
          >
            {(variant === "icon" || variant === "both") && it.icon && (
              <span className="kapi-seg__ico">{it.icon}</span>
            )}
            {variant !== "icon" && <span>{it.label}</span>}
            {it.count != null && (
              <>
                {/* El espacio separa label y número en el nombre accesible («Activos 4760»), igual que KapiTabs. */}{" "}
                <span className="kapi-seg__n">{formatCount(it.count, formatLocale)}</span>
              </>
            )}
          </button>
        );
        if (variant === "icon" && it.label)
          return (
            <KapiTooltip key={it.id} label={it.label} prefer="top">
              {btn}
            </KapiTooltip>
          );
        return btn;
      })}
      {/* `disabled` como un campo nativo: un control deshabilitado no se envía con el formulario. */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={value === undefined ? "" : String(value)}
          disabled={disabled || undefined}
        />
      )}
    </div>
  );
};
