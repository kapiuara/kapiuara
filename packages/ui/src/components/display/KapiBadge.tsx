import type { HTMLAttributes, ReactNode } from "react";
import "./display.css";

export type KapiBadgeVariant = "neutral" | "primary" | "success" | "info" | "warning" | "danger";
export type KapiBadgeTone = "subtle" | "solid";
export type KapiBadgeSize = "sm" | "md";

export type KapiBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Rol semántico (color). `neutral` es el gris calmo por defecto. */
  variant?: KapiBadgeVariant;
  /** `subtle` = fondo suave + borde; `solid` = color pleno con texto `-fg`. */
  tone?: KapiBadgeTone;
  /** Tamaño: `sm` · `md`. */
  size?: KapiBadgeSize;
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
}: Pick<KapiBadgeProps, "variant" | "tone" | "size" | "className"> = {}): string =>
  [
    "kapi-badge",
    `kapi-badge--${variant}`,
    tone === "solid" && "kapi-badge--solid",
    size !== "md" && `kapi-badge--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Pastilla de estado/etiqueta, con los tokens semánticos por rol. */
export function KapiBadge({
  variant = "neutral",
  tone = "subtle",
  size = "md",
  dot = false,
  className,
  children,
  ...rest
}: KapiBadgeProps) {
  return (
    <span className={badgeClasses({ variant, tone, size, className })} {...rest}>
      {dot && <span className="kapi-badge__dot" aria-hidden />}
      {children}
    </span>
  );
}
