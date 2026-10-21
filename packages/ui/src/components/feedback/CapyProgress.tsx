import type { HTMLAttributes, ReactNode } from "react";
import {
  circleDash,
  clampPercent,
  formatPercent,
  progressClasses,
  type CapyProgressTone
} from "./progressLogic";
import "./feedback.css";

export type CapyProgressSize = "sm" | "md" | "lg";

/**
 * Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al contenedor; el `role="progressbar"` y su
 * nombre son del indicador: se nombra con `label` o `ariaLabel` (por eso `aria-label` nativo no se acepta).
 */
export type CapyProgressProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "aria-label"> & {
  /** Avance 0–100 (se clampa). */
  value: number;
  /** Forma: barra horizontal o anillo. */
  variant?: "bar" | "circle";
  /** Color del avance según el significado. */
  tone?: CapyProgressTone;
  /** Tamaño: grosor de la barra o diámetro del anillo. */
  size?: CapyProgressSize;
  /** Rótulo sobre la barra (o bajo el anillo). */
  label?: ReactNode;
  /** Muestra el porcentaje (a la derecha de la barra / en el centro del anillo). */
  showValue?: boolean;
  /** Nombre accesible si no hay `label`. */
  ariaLabel?: string;
};

const RING = { sm: 36, md: 56, lg: 84 } as const;
const STROKE = { sm: 4, md: 6, lg: 8 } as const;

/** Progreso lineal (por defecto) o circular (`variant="circle"`) sobre tokens semánticos. */
export function CapyProgress({
  value,
  variant = "bar",
  tone = "primary",
  size = "md",
  label,
  showValue = false,
  ariaLabel,
  className,
  ...rest
}: CapyProgressProps) {
  const pct = clampPercent(value);
  const classes = progressClasses({ tone, size, variant, className });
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
      <div {...rest} className={classes}>
        <div className="capy-progress__ring" style={{ width: box, height: box }} {...aria}>
          <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} aria-hidden>
            <circle className="capy-progress__track" cx={box / 2} cy={box / 2} r={r} strokeWidth={stroke} />
            <circle
              className="capy-progress__arc"
              cx={box / 2}
              cy={box / 2}
              r={r}
              strokeWidth={stroke}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${box / 2} ${box / 2})`}
            />
          </svg>
          {showValue && <span className="capy-progress__center">{formatPercent(pct)}</span>}
        </div>
        {label && <span className="capy-progress__label">{label}</span>}
      </div>
    );
  }

  return (
    <div {...rest} className={classes}>
      {(label || showValue) && (
        <div className="capy-progress__head">
          {label && <span className="capy-progress__label">{label}</span>}
          {showValue && <span className="capy-progress__value">{formatPercent(pct)}</span>}
        </div>
      )}
      <div className="capy-progress__bar" {...aria}>
        <div className="capy-progress__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
