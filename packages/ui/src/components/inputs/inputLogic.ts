// Decisiones puras de KapiInput con adornos (íconos, prefijo/sufijo, botón de limpiar, atajo).
import type { ReactNode } from "react";
import type { KapiFieldStatus } from "./KapiField";

export type KapiInputBoxSize = "sm" | "md" | "lg";

/** Adornos que obligan a envolver el input en una caja (`.kapi-inputbox`). */
export type KapiInputAdornments = {
  startIcon?: ReactNode | undefined;
  endIcon?: ReactNode | undefined;
  prefix?: ReactNode | undefined;
  suffix?: ReactNode | undefined;
  clearable?: boolean | undefined;
  reveal?: boolean | undefined;
  shortcut?: string | undefined;
};

/** ¿El adorno se dibuja? `null`, `undefined`, booleanos y `""` no (React no los pinta). */
export const present = (node: ReactNode): boolean => node != null && typeof node !== "boolean" && node !== "";

/** ¿Hay algún adorno? Sin adornos el input se renderiza igual que siempre (sin envoltorio). */
export const hasAdornments = ({
  startIcon,
  endIcon,
  prefix,
  suffix,
  clearable,
  reveal,
  shortcut
}: KapiInputAdornments): boolean =>
  present(startIcon) ||
  present(endIcon) ||
  present(prefix) ||
  present(suffix) ||
  Boolean(clearable) ||
  Boolean(reveal) ||
  Boolean(shortcut);

/** ¿El valor tiene algo? Decide si se muestra el botón de limpiar. */
export const hasValue = (value: unknown): boolean => {
  if (value == null) return false;
  if (Array.isArray(value)) return value.length > 0;
  return String(value) !== "";
};

/** Clases de la caja que envuelve input + adornos: es la que lleva borde, fondo y anillo de foco. */
export const inputBoxClasses = ({
  size = "md",
  status,
  disabled = false,
  className = ""
}: {
  size?: KapiInputBoxSize | undefined;
  status?: KapiFieldStatus | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-inputbox",
    size !== "md" && `kapi-inputbox--${size}`,
    status && `kapi-inputbox--${status}`,
    disabled && "is-disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");
