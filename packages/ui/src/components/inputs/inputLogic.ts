// Decisiones puras de KapiInput con adornos (íconos, prefijo/sufijo, botón de limpiar, atajo).
import type { ReactNode } from "react";
import type { KapiFieldVisualStatus } from "./KapiField";
import { controlSizeName, type KapiControlSize } from "../scaleLogic";

export type KapiInputBoxSize = KapiControlSize;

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
  status?: KapiFieldVisualStatus | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-inputbox",
    `kapi-inputbox--${controlSizeName(size)}`,
    status && `kapi-inputbox--${status}`,
    disabled && "is-disabled",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * El `type` que hay que forzar en el campo, o `undefined` para dejar el que pasó el consumidor.
 *
 * Vive acá y no dentro del componente para poder PROBAR el caso del `disabled`: es lo único que
 * evita un frame con la contraseña en claro cuando el campo se deshabilita, porque React pinta y
 * DESPUÉS corre el efecto que resetea el estado. Dentro del componente eso no se puede afirmar
 * —`act()` vacía los efectos antes de que un test mire el render intermedio—, así que la decisión
 * sale a una función pura y el test la fija.
 */
export const tipoDeCampo = ({
  reveal,
  revealed,
  disabled
}: {
  reveal?: boolean | undefined;
  revealed: boolean;
  disabled?: boolean | undefined;
}): "text" | undefined => (reveal && revealed && !disabled ? "text" : undefined);
