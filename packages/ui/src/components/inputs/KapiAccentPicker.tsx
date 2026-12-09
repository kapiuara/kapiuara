import { useId, useRef } from "react";
import type { CSSProperties, HTMLAttributes, KeyboardEvent, Ref } from "react";
import { RotateCcw } from "lucide-react";
import "./KapiAccentPicker.css";
import { KAPI_ACCENTS, type KapiAccentName } from "../../hooks/accentLogic";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { ACCENT_PICKER_PRESETS, accentPickerSelection, customColorValue } from "./accentPickerLogic";
import { ACCENT_PICKER_SLOTS } from "./accentPickerSlots";
import { nextRadioIndex } from "./segmentedLogic";

/** Textos de `KapiAccentPicker`: el nombre del grupo, las dos opciones fijas y el de cada preset. */
export type KapiAccentPickerLabels = {
  /** Nombre accesible del grupo. */
  label: string;
  /** La opción que vuelve al color del sistema. */
  systemDefault: string;
  /** Etiqueta del selector de color propio. */
  custom: string;
} & Record<KapiAccentName, string>;

export const DEFAULT_ACCENT_PICKER_LABELS: KapiAccentPickerLabels = {
  label: "Color",
  systemDefault: "Por defecto",
  custom: "Otro color",
  red: "Rojo",
  orange: "Naranja",
  amber: "Ámbar",
  lime: "Lima",
  green: "Verde",
  teal: "Verde azulado",
  cyan: "Cian",
  blue: "Azul",
  indigo: "Índigo",
  violet: "Violeta",
  pink: "Rosa",
  slate: "Pizarra"
};

/** Clases por parte de `KapiAccentPicker`. */
export type KapiAccentPickerClassNames = KapiClassNames<"accentPicker">;

export type KapiAccentPickerProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "defaultValue" | "role" | "children"
> & {
  /**
   * Avisa el color elegido después de aplicarlo: el nombre de un preset (`"teal"`), un hex del selector
   * propio, o `""` al volver al color del sistema. Sirve para guardarlo también en el servidor.
   */
  onChange?: ((accent: string) => void) | undefined;
  /**
   * Muestra el selector de color propio, además de los presets.
   * @default true
   */
  custom?: boolean | undefined;
  /** Textos del componente. */
  labels?: KapiLabelsOverride<KapiAccentPickerLabels> | undefined;
  /** Clases por parte (`root`, `group`, `swatch`, `custom`, `input`). */
  classNames?: KapiAccentPickerClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

type Option = { key: string; value: string; label: string; swatch?: string };

/* Sin color propio, el selector se dibuja como una rueda con los presets, para que no parezca uno más. */
const WHEEL = {
  "--kapi-accentpick-wheel": `conic-gradient(${[...ACCENT_PICKER_PRESETS, ACCENT_PICKER_PRESETS[0]!].map((n) => KAPI_ACCENTS[n]).join(", ")})`
} as CSSProperties;

/**
 * Deja que la persona elija el color del sistema: el del sistema («Por defecto»), uno de los presets de
 * `KAPI_ACCENTS` o uno propio. Lee y escribe `useKapiTheme().accent`, así que no tiene `value`: la
 * elección es una preferencia de la persona, como el tema, y se guarda en el `storageNamespace` de la
 * raíz. En una raíz con `accent` ocupa su lugar: tiñe el fondo y se ajusta a AA, y lo que el sistema fijó
 * a mano le sigue ganando. Para que cada usuario tenga la suya, la raíz lleva un namespace con su id.
 */
export function KapiAccentPicker({
  onChange,
  custom = true,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiAccentPickerProps) {
  const { accent, setAccent } = useKapiTheme();
  const tx = useLabels("accentPicker", DEFAULT_ACCENT_PICKER_LABELS, labels);
  const groupRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const selection = accentPickerSelection(accent);

  const options: Option[] = [
    { key: "default", value: "", label: tx.systemDefault },
    ...ACCENT_PICKER_PRESETS.map((name) => ({
      key: name,
      value: name,
      label: tx[name],
      swatch: KAPI_ACCENTS[name]
    }))
  ];
  const checkedIndex =
    selection.kind === "default"
      ? 0
      : selection.kind === "preset"
        ? options.findIndex((o) => o.key === selection.name)
        : -1;

  const choose = (value: string) => {
    setAccent(value || null);
    onChange?.(value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = nextRadioIndex(options.length, checkedIndex, logicalKeyOf(e));
    const target = next === undefined ? undefined : options[next];
    if (next === undefined || !target) return;
    e.preventDefault();
    choose(target.value);
    groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div ref={ref} {...rest} {...slot(ACCENT_PICKER_SLOTS, "root", classNames, className)}>
      <div
        ref={groupRef}
        role="radiogroup"
        aria-label={tx.label}
        onKeyDown={onKeyDown}
        {...slot(ACCENT_PICKER_SLOTS, "group", classNames)}
      >
        {options.map((o, i) => (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={i === checkedIndex}
            aria-label={o.label}
            title={o.label}
            tabIndex={i === Math.max(checkedIndex, 0) ? 0 : -1}
            onClick={() => choose(o.value)}
            {...(o.swatch ? { style: { "--kapi-swatch": o.swatch } as CSSProperties } : {})}
            {...slot(ACCENT_PICKER_SLOTS, "swatch", classNames)}
          >
            {o.swatch ? null : <RotateCcw size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {custom && (
        <label
          htmlFor={inputId}
          {...(selection.kind === "custom" ? {} : { style: WHEEL })}
          {...slot(ACCENT_PICKER_SLOTS, "custom", classNames, selection.kind === "custom" && "is-on")}
        >
          <input
            id={inputId}
            type="color"
            value={customColorValue(accent)}
            onChange={(e) => choose(e.target.value)}
            {...slot(ACCENT_PICKER_SLOTS, "input", classNames)}
          />
          {tx.custom}
        </label>
      )}
    </div>
  );
}
