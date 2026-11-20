import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import {
  isFamilyTone,
  resolveBadgeLook,
  type KapiBadgeAppearance,
  type KapiTone,
  type KapiToneName
} from "../tone";
import "./display.css";

export type { KapiBadgeAppearance } from "../tone";
/** @deprecated Usar `KapiTone` (el color del badge ahora va en `tone`). */
export type KapiBadgeVariant = KapiTone;
/** @deprecated Usar `KapiBadgeAppearance` (la forma del badge ahora va en `variant`). */
export type KapiBadgeTone = KapiBadgeAppearance;
export type KapiBadgeSize = "sm" | "md";

export type KapiBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` del badge. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /**
   * Rol semántico (color): un `KapiTone` o una familia propia de la app (`toneFamilies`).
   * `neutral` es el gris calmo por defecto. Los valores `subtle`/`solid` acá están deprecados: la
   * forma va en `variant`.
   */
  tone?: KapiToneName | KapiBadgeAppearance | undefined;
  /**
   * Forma: `subtle` = fondo suave + borde; `solid` = color pleno con texto `-fg`. Un color acá
   * (`variant="danger"`) está deprecado: el color va en `tone`.
   */
  variant?: KapiBadgeAppearance | KapiTone | undefined;
  /** Tamaño: `sm` · `md`. */
  size?: KapiBadgeSize | undefined;
  /** Punto de color a la izquierda. */
  dot?: boolean | undefined;
  /** Contenido del badge (texto corto o número). */
  children?: ReactNode;
};

/** Clases de un badge. Pura y exportada: es lo que se testea (no el markup). */
export const badgeClasses = ({
  tone,
  variant,
  size = "md",
  className = ""
}: Pick<KapiBadgeProps, "variant" | "tone" | "size" | "className"> = {}): string => {
  // Una familia propia no es un `KapiTone`: va por `kapi-badge--family` y sus variables locales.
  const family = isFamilyTone(tone);
  const look = resolveBadgeLook(family ? undefined : tone, variant);
  return [
    "kapi-badge",
    family ? "kapi-badge--family" : `kapi-badge--${look.tone}`,
    look.appearance === "solid" && "kapi-badge--solid",
    size !== "md" && `kapi-badge--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");
};

/** Pastilla de estado/etiqueta, con los tokens semánticos por rol. */
export function KapiBadge({
  tone,
  variant,
  size = "md",
  dot = false,
  className,
  style,
  children,
  ...rest
}: KapiBadgeProps) {
  // Una familia sin registrar vuelve como `undefined` (el neutral) y avisa en desarrollo.
  const family = useToneLook("KapiBadge", tone);
  return (
    <span
      className={badgeClasses({ tone: family.tone, variant, size, className })}
      style={family.style ? { ...family.style, ...style } : style}
      {...rest}
    >
      {dot && <span className="kapi-badge__dot" aria-hidden />}
      {children}
    </span>
  );
}
