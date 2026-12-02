import { isFamilyTone, type KapiFamilyTone } from "../tone";
import type { KapiSize } from "../scaleLogic";
export type KapiProgressTone = "primary" | "success" | "warning" | "danger";

/** Lleva `value` al rango 0–100. NaN/undefined/Infinity-negativo -> 0; +Infinity -> 100. */
export const clampPercent = (value: number): number => {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
};

/** Texto del valor, sin decimales sueltos: `42%`. */
export const formatPercent = (value: number): string => `${Math.round(clampPercent(value))}%`;

/** Geometría del anillo SVG: circunferencia y desplazamiento del trazo para `value`. */
export const circleDash = (value: number, radius: number): { circumference: number; offset: number } => {
  const circumference = 2 * Math.PI * radius;
  return { circumference, offset: circumference * (1 - clampPercent(value) / 100) };
};

/** Clases del contenedor de progreso. */
export const progressClasses = ({
  tone = "primary",
  size = "md",
  variant = "bar",
  className = ""
}: {
  tone?: KapiProgressTone | KapiFamilyTone | undefined;
  size?: KapiSize | undefined;
  variant?: "bar" | "circle" | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-progress",
    variant === "circle" && "kapi-progress--circle",
    // Una familia propia de la app NO es un tono de la librería: va por `kapi-progress--family` y sus
    // variables locales. Sin esto emitía `kapi-progress--<nombre>`, que no existe en ningún CSS: la familia
    // se aceptaba y no pintaba nada.
    isFamilyTone(tone) ? "kapi-progress--family" : `kapi-progress--${tone}`,
    `kapi-progress--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");
