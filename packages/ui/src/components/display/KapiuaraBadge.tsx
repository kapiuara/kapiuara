import type { HTMLAttributes, ReactNode } from "react";
import "./display.css";

export type KapiuaraBadgeVariant = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type KapiuaraBadgeTone = "subtle" | "solid";
export type KapiuaraBadgeSize = "sm" | "md";

export type KapiuaraBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Rol semántico (color). `neutral` es el gris calmo por defecto. */
  variant?: KapiuaraBadgeVariant;
  /** `subtle` = fondo suave + borde; `solid` = color pleno con texto `-fg`. */
  tone?: KapiuaraBadgeTone;
  /** Tamaño: `sm` · `md`. */
  size?: KapiuaraBadgeSize;
  /** Punto de color a la izquierda. */
  dot?: boolean;
  /** Contenido del badge (texto corto o número). */
  children?: ReactNode;
};

/** Clases de un badge. Pura y exportada: es lo que se testea (no el markup). */
export const badgeClasses = ({
  variant = "neutral",
  tone = "subtle",
  size = "md",
  className = ""
}: Pick<KapiuaraBadgeProps, "variant" | "tone" | "size" | "className"> = {}): string =>
  [
    "kapiuara-badge",
    `kapiuara-badge--${variant}`,
    tone === "solid" && "kapiuara-badge--solid",
    size !== "md" && `kapiuara-badge--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Pastilla de estado/etiqueta de Suave, con los tokens semánticos por rol. */
export function KapiuaraBadge({
  variant = "neutral",
  tone = "subtle",
  size = "md",
  dot = false,
  className,
  children,
  ...rest
}: KapiuaraBadgeProps) {
  return (
    <span className={badgeClasses({ variant, tone, size, className })} {...rest}>
      {dot && <span className="kapiuara-badge__dot" aria-hidden />}
      {children}
    </span>
  );
}
