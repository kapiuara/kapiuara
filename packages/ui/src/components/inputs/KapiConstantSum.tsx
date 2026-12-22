import type { KapiClassNames } from "../slotCatalog";
import { AlertTriangle, Check } from "lucide-react";
import {
  useId,
  useState,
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
import {
  constantSumRemainder,
  sumOf,
  typedShare,
  validateConstantSum,
  type KapiConstantSumError,
  type KapiConstantSumValue
} from "./constantSumLogic";
import { CONSTANT_SUM_SLOTS } from "./constantSumSlots";
import { FIELD_SLOTS } from "./fieldSlots";
import {
  assignRef,
  focusLeaves,
  joinIds,
  resolveFieldMessage,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import { present } from "./inputLogic";
import { fieldMessages } from "./KapiField";
import { KapiFieldset } from "./KapiFieldset";
import { KapiInput } from "./KapiInput";
import "./KapiConstantSum.css";
import type { KapiSize } from "../scaleLogic";

export { sumOf, validateConstantSum };
export type { KapiConstantSumError, KapiConstantSumValue };

/** Textos de `KapiConstantSum` (clave `constantSum`). */
export type KapiConstantSumLabels = {
  /** La suma corrida sobre el total («Suma: 80 de 100»). */
  sum: (sum: number, total: number) => string;
  /** Lo que falta para llegar al total («faltan 20»). */
  under: (left: number) => string;
  /** Lo que sobra del total («sobran 10»). */
  over: (extra: number) => string;
  /** La suma coincide con el total. */
  exact: string;
};

export const DEFAULT_CONSTANT_SUM_LABELS: KapiConstantSumLabels = {
  sum: (sum, total) => `Suma: ${sum} de ${total}`,
  under: (left) => (left === 1 ? "falta 1" : `faltan ${left}`),
  over: (extra) => (extra === 1 ? "sobra 1" : `sobran ${extra}`),
  exact: "completo"
};

/** Partes de `KapiConstantSum` que acepta `classNames`. */
export type KapiConstantSumClassNames = KapiClassNames<"constantSum">;

/** Una opción de `KapiConstantSum`. */
export type KapiConstantSumOption<Id extends string = string> = {
  /** Id de la opción: es la clave de su número en `value`. */
  id: Id;
  /** Rótulo de la opción (el `<label>` de su campo). */
  label: ReactNode;
};

/** Props de `KapiConstantSum`. Atributos nativos (`id`, `style`, `data-*`…) van al `<fieldset>`. */
export type KapiConstantSumProps<Id extends string = string> = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "onChange" | "defaultValue" | "name" | "disabled" | "onBlur"
> & {
  /** Opciones, en orden: una fila con su campo numérico por cada una. */
  options: readonly KapiConstantSumOption<Id>[];
  /** El total a repartir (por ejemplo 100). */
  total: number;
  /** Controlado: cuánto lleva cada opción. Una opción sin número no tiene clave. */
  value?: KapiConstantSumValue<NoInfer<Id>> | undefined;
  /** No controlado: el reparto inicial. */
  defaultValue?: KapiConstantSumValue<NoInfer<Id>> | undefined;
  /** Recibe el reparto completo en cada cambio, mientras se escribe. */
  onChange?: ((value: KapiConstantSumValue<Id>) => void) | undefined;
  /** Unidad que acompaña a cada campo (`%`, `pts`). */
  unit?: ReactNode | undefined;
  /** Escalón de los números: lo tipeado se ajusta al más cercano. @default 1 (enteros) */
  step?: number | undefined;
  /** Mínimo de cada opción. @default 0 */
  min?: number | undefined;
  /** Nombre para formularios nativos: cada campo se envía como `<name>-<id>`. */
  name?: string | undefined;
  /** Deshabilita el grupo entero. */
  disabled?: boolean | undefined;
  /**
   * Marca los campos inválidos (`aria-invalid`). El control no bloquea al escribir ni se marca solo:
   * la app decide con `validateConstantSum`, que devuelve el motivo.
   */
  invalid?: boolean | undefined;
  /** Pregunta obligatoria: asterisco en la leyenda. Lo valida `validateConstantSum` (`required`). */
  required?: boolean | undefined;
  /** Leyenda del grupo (`<legend>`). */
  label?: ReactNode | undefined;
  /** Ayuda bajo la suma. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo el control, `above` entre la leyenda y el control. El mensaje de
   * `error` queda siempre abajo.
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
   * Con `false` el mensaje de error no lleva `role="alert"`: sigue atado al grupo por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Se llama cuando el foco sale del grupo entero (moverse entre campos no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLFieldSetElement>) => void) | undefined;
  /** Textos propios (`sum`, `under`, `over`, `exact`); se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiConstantSumLabels> | undefined;
  /** Clases por parte: `classNames={{ row: "mi-fila" }}`. Se suman a las propias. */
  classNames?: KapiConstantSumClassNames | undefined;
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
};

type Shares = Partial<Record<string, number>>;

/**
 * Repartir un total entre opciones: un campo numérico por opción y, al pie, la suma corrida con lo
 * que falta o sobra (región viva, con ícono además del color). Se escribe libremente: cada tecla
 * actualiza el valor con el número ajustado a `step` y `min`, y al salir del campo se muestra ese
 * número. El control no bloquea ni se marca inválido solo: `validateConstantSum` devuelve el motivo
 * (`required`, `under`, `over`) y la app lo pasa por `invalid` / `error`.
 */
export const KapiConstantSum = <Id extends string = string>(props: KapiConstantSumProps<Id>) => {
  const {
    options,
    total,
    value: valueProp,
    defaultValue,
    onChange,
    unit,
    step = 1,
    min = 0,
    name,
    disabled = false,
    invalid,
    required = false,
    label,
    help,
    helpPosition,
    labelSize,
    error,
    errorAnnounce = true,
    onBlur,
    labels,
    className,
    classNames,
    ref,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const tx = useLabels("constantSum", DEFAULT_CONSTANT_SUM_LABELS, labels);
  const baseId = useId();
  const [value, setValue, , resetValue] = useControllableState<Shares>(
    valueProp as Shares | undefined,
    () => (defaultValue as Shares | undefined) ?? {},
    onChange as ((next: Shares) => void) | undefined
  );
  // Lo que se está escribiendo en un campo (`2,` o `-` todavía no son un número): se muestra tal
  // cual mientras el campo tiene el foco, y al salir vuelve a mostrarse el número guardado.
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  const formResetRef = useFormReset(() => {
    resetValue();
    setDraft(null);
  });

  const type = (id: string, text: string) => {
    setDraft({ id, text });
    const share = typedShare(text, { min, step });
    if (share === undefined || (share ?? undefined) === value[id]) return;
    const next: Shares = {};
    for (const [key, n] of Object.entries(value)) if (key !== id && n !== undefined) next[key] = n;
    if (share !== null) next[id] = share;
    setValue(next);
  };

  const sum = sumOf(value);
  const left = constantSumRemainder(value, total);
  const state = left === 0 ? "exact" : left < 0 ? "over" : "under";
  const detail = state === "exact" ? tx.exact : state === "over" ? tx.over(-left) : tx.under(left);

  const {
    message,
    description,
    invalid: resolvedInvalid,
    status
  } = resolveFieldMessage(error, help, invalid, undefined);
  const helpId = present(message) ? `${baseId}-help` : undefined;
  const descriptionId = present(description) ? `${baseId}-desc` : undefined;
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

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (focusLeaves(event.relatedTarget, event.currentTarget)) onBlur?.(event);
  };

  return (
    <KapiFieldset
      {...rest}
      labelSize={labelSize}
      {...slot(CONSTANT_SUM_SLOTS, "root", classNames, className)}
      ref={(node: HTMLFieldSetElement | null) => {
        formResetRef(node);
        assignRef(ref, node);
      }}
      disabled={disabled}
      aria-describedby={joinIds(describedBy, descriptionId, helpId)}
      onBlur={handleBlur}
      legend={
        label == null ? undefined : (
          <>
            {label}
            {required && (
              <span {...slot(FIELD_SLOTS, "required")} aria-hidden="true">
                {"*"}
              </span>
            )}
          </>
        )
      }
    >
      {above}
      <div {...slot(CONSTANT_SUM_SLOTS, "rows", classNames)}>
        {options.map((option, index) => {
          const inputId = `${baseId}-input-${index}`;
          const share = value[option.id];
          return (
            <div key={option.id} {...slot(CONSTANT_SUM_SLOTS, "row", classNames)}>
              <label htmlFor={inputId} {...slot(CONSTANT_SUM_SLOTS, "label", classNames)}>
                {option.label}
              </label>
              <div {...slot(CONSTANT_SUM_SLOTS, "control", classNames)}>
                <KapiInput
                  id={inputId}
                  type="text"
                  inputMode={step % 1 === 0 && min >= 0 ? "numeric" : "decimal"}
                  autoComplete="off"
                  {...(name === undefined ? {} : { name: `${name}-${option.id}` })}
                  value={draft?.id === option.id ? draft.text : share === undefined ? "" : String(share)}
                  onChange={(event) => type(option.id, event.target.value)}
                  onBlur={() => setDraft(null)}
                  disabled={disabled}
                  {...(resolvedInvalid === undefined ? {} : { invalid: resolvedInvalid })}
                  {...(present(unit) ? { suffix: unit } : {})}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div {...slot(CONSTANT_SUM_SLOTS, "footer", classNames)} role="status" data-state={state}>
        {state !== "under" && (
          <span {...slot(CONSTANT_SUM_SLOTS, "icon", classNames)} aria-hidden="true">
            {state === "exact" ? (
              <Check size={15} strokeWidth={2.4} />
            ) : (
              <AlertTriangle size={15} strokeWidth={2.2} />
            )}
          </span>
        )}
        <span>{`${tx.sum(sum, total)} · ${detail}`}</span>
      </div>
      {below}
    </KapiFieldset>
  );
};
