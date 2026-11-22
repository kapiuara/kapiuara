import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import {
  circleDash,
  clampPercent,
  formatPercent,
  progressClasses,
  type KapiProgressTone
} from "./progressLogic";
import "./feedback.css";

export type KapiProgressSize = "sm" | "md" | "lg";

/**
 * Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor; el `role="progressbar"` y su
 * nombre son del indicador: se nombra con `label` o, si no hay, con `aria-label` (que va al indicador, no al contenedor).
 */
export type KapiProgressProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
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
  className,
  ...rest
}: KapiProgressProps) {
  // Una familia registrada llega como variables locales; una sin registrar avisa y cae al default.
  const family = useToneLook("KapiProgress", tone);
  const pct = clampPercent(value);
  const classes = progressClasses({ tone: family.tone, size, variant, className });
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
      <div {...rest} className={classes} style={{ ...family.style, ...rest.style }}>
        <div className="kapi-progress__ring" style={{ width: box, height: box }} {...aria}>
          <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} aria-hidden>
            <circle className="kapi-progress__track" cx={box / 2} cy={box / 2} r={r} strokeWidth={stroke} />
            <circle
              className="kapi-progress__arc"
              cx={box / 2}
              cy={box / 2}
              r={r}
              strokeWidth={stroke}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${box / 2} ${box / 2})`}
            />
          </svg>
          {showValue && <span className="kapi-progress__center">{formatPercent(pct)}</span>}
        </div>
        {label && <span className="kapi-progress__label">{label}</span>}
      </div>
    );
  }

  return (
    <div {...rest} className={classes} style={{ ...family.style, ...rest.style }}>
      {(label || showValue) && (
        <div className="kapi-progress__head">
          {label && <span className="kapi-progress__label">{label}</span>}
          {showValue && <span className="kapi-progress__value">{formatPercent(pct)}</span>}
        </div>
      )}
      <div className="kapi-progress__bar" {...aria}>
        <div className="kapi-progress__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
