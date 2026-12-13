import { isFamilyTone, type KapiFamilyTone } from "../tone";
import type { KapiSize } from "../scaleLogic";
export type KapiProgressTone = "primary" | "success" | "warning" | "danger";

/** Lleva `value` al rango 0–100. NaN/undefined/Infinity-negativo -> 0; +Infinity -> 100. */
export const clampPercent = (value: number): number => {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
};

const percentFormatters = new Map<string, Intl.NumberFormat>();

/**
 * Texto de un valor de 0 a 100 (se clampa). Sin `options`, la forma de siempre: entero y sin espacio
 * (`42%`), igual en cualquier locale. Con `options` lo arma `Intl.NumberFormat` con `style: "percent"`,
 * con los decimales, la coma y el espacio del locale (`locale`, `"es"` por defecto): `93,9 %` en `es`,
 * con espacio duro antes del signo; `93.9%` en `en-US`. El espacio lo decide el CLDR de cada locale
 * (`es-AR` no lo lleva en el ICU de Node 24).
 */
export const formatPercent = (
  value: number,
  options?: {
    /** Locale de `Intl.NumberFormat`. @default "es" */
    locale?: string | undefined;
    /** Decimales como máximo. @default 0 */
    maximumFractionDigits?: number | undefined;
    /** Decimales como mínimo (con ceros a la derecha). @default 0 */
    minimumFractionDigits?: number | undefined;
  }
): string => {
  if (options === undefined) return `${Math.round(clampPercent(value))}%`;
  const { locale = "es", maximumFractionDigits = 0, minimumFractionDigits = 0 } = options;
  const max = Math.max(maximumFractionDigits, minimumFractionDigits);
  const key = `${locale}|${minimumFractionDigits}|${max}`;
  let f = percentFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits,
      maximumFractionDigits: max
    });
    percentFormatters.set(key, f);
  }
  return f.format(clampPercent(value) / 100);
};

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
