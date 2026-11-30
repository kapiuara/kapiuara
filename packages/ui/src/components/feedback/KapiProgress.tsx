import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import {
  circleDash,
  clampPercent,
  formatPercent,
  progressClasses,
  type KapiProgressTone
} from "./progressLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { PROGRESS_SLOTS } from "./progressSlots";
import "./feedback.css";

/** Partes de `KapiProgress` que acepta `classNames` (`root`, `head`, `label`, `value`, `bar`, `fill`, `ring`, `track`, `arc`, `center`). */
export type KapiProgressClassNames = KapiClassNames<"progress">;

export type KapiProgressSize = "sm" | "md" | "lg";

/**
 * Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor; el `role="progressbar"` y su
 * nombre son del indicador: se nombra con `label` o, si no hay, con `aria-label` (que va al indicador, no al contenedor).
 */
export type KapiProgressProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (la barra dibuja `head`/`bar`/`fill`/`value`; el anillo `ring`/`track`/`arc`/`center`). Se suman a las propias. */
  classNames?: KapiProgressClassNames | undefined;
  /** Avance 0–100 (se clampa). */
  value: number;
  /** Forma: barra horizontal o anillo. */
  variant?: "bar" | "circle" | undefined;
  /** Color del avance según el significado. */
  tone?: KapiProgressTone | undefined;
  /** Tamaño: grosor de la barra o diámetro del anillo. */
  size?: KapiProgressSize | undefined;
  /** Rótulo sobre la barra (o bajo el anillo). */
  label?: ReactNode;
  /** Muestra el porcentaje (a la derecha de la barra / en el centro del anillo). */
  showValue?: boolean | undefined;
};

const RING = { sm: 36, md: 56, lg: 84 } as const;
const STROKE = { sm: 4, md: 6, lg: 8 } as const;

/** Progreso lineal (por defecto) o circular (`variant="circle"`) sobre tokens semánticos. */
export function KapiProgress({
  value,
  variant = "bar",
  tone = "primary",
  size = "md",
  label,
  showValue = false,
  "aria-label": ariaLabel,
  classNames,
  className,
  ...rest
}: KapiProgressProps) {
  // Una familia registrada llega como variables locales; una sin registrar avisa y cae al default.
  const family = useToneLook("KapiProgress", tone);
  const pct = clampPercent(value);
  // La base y los modificadores (tono, tamaño, forma) los arma `progressClasses`: `root` es `null`.
  const classes = progressClasses({ tone: family.tone, size, variant, className });
  // Un `data-slot` que llega por `rest` gana: un `KapiProgress` embebido (la barra de cada archivo de
  // `KapiFileUpload`) es una parte del componente que lo contiene, y el atributo dice cuál. Ver `slotCatalog.ts`.
  const outerSlot = (rest as { "data-slot"?: string | undefined })["data-slot"];
  const embeddedSlot = outerSlot ? { "data-slot": outerSlot } : {};
  const aria = {
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(pct),
    "aria-label": typeof label === "string" ? label : ariaLabel
  } as const;

  if (variant === "circle") {
    const box = RING[size];
    const stroke = STROKE[size];
    const r = (box - stroke) / 2;
    const { circumference, offset } = circleDash(pct, r);
    return (
      <div
        {...rest}
        {...slot(PROGRESS_SLOTS, "root", classNames, classes)}
        {...embeddedSlot}
        style={{ ...family.style, ...rest.style }}
      >
        <div {...slot(PROGRESS_SLOTS, "ring", classNames)} style={{ width: box, height: box }} {...aria}>
          <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} aria-hidden>
            <circle
              {...slot(PROGRESS_SLOTS, "track", classNames)}
              cx={box / 2}
              cy={box / 2}
              r={r}
              strokeWidth={stroke}
            />
            <circle
              {...slot(PROGRESS_SLOTS, "arc", classNames)}
              cx={box / 2}
              cy={box / 2}
              r={r}
              strokeWidth={stroke}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${box / 2} ${box / 2})`}
            />
          </svg>
          {showValue && <span {...slot(PROGRESS_SLOTS, "center", classNames)}>{formatPercent(pct)}</span>}
        </div>
        {label && <span {...slot(PROGRESS_SLOTS, "label", classNames)}>{label}</span>}
      </div>
    );
  }

  return (
    <div
      {...rest}
      {...slot(PROGRESS_SLOTS, "root", classNames, classes)}
      {...embeddedSlot}
      style={{ ...family.style, ...rest.style }}
    >
      {(label || showValue) && (
        <div {...slot(PROGRESS_SLOTS, "head", classNames)}>
          {label && <span {...slot(PROGRESS_SLOTS, "label", classNames)}>{label}</span>}
          {showValue && <span {...slot(PROGRESS_SLOTS, "value", classNames)}>{formatPercent(pct)}</span>}
        </div>
      )}
      <div {...slot(PROGRESS_SLOTS, "bar", classNames)} {...aria}>
        <div {...slot(PROGRESS_SLOTS, "fill", classNames)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
