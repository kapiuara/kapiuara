import type { HTMLAttributes, ReactNode } from "react";
import "./display.css";

export type CapyBadgeVariant = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type CapyBadgeTone = "subtle" | "solid";
export type CapyBadgeSize = "sm" | "md";

export type CapyBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Rol semántico (color). `neutral` es el gris calmo por defecto. */
  variant?: CapyBadgeVariant;
  /** `subtle` = fondo suave + borde; `solid` = color pleno con texto `-fg`. */
  tone?: CapyBadgeTone;
  /** Tamaño: `sm` · `md`. */
  size?: CapyBadgeSize;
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
}: Pick<CapyBadgeProps, "variant" | "tone" | "size" | "className"> = {}): string =>
  [
    "capy-badge",
    `capy-badge--${variant}`,
    tone === "solid" && "capy-badge--solid",
    size !== "md" && `capy-badge--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Pastilla de estado/etiqueta de Suave, con los tokens semánticos por rol. */
export function CapyBadge({
  variant = "neutral",
  tone = "subtle",
  size = "md",
  dot = false,
  className,
  children,
  ...rest
}: CapyBadgeProps) {
  return (
    <span className={badgeClasses({ variant, tone, size, className })} {...rest}>
      {dot && <span className="capy-badge__dot" aria-hidden />}
      {children}
    </span>
  );
}
