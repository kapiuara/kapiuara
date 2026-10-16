import type { CSSProperties, HTMLAttributes } from "react";
import { colorIndexFrom, initialsFrom } from "./avatarLogic";
import type { CapyBadgeVariant } from "./CapyBadge";
import "./display.css";

export type CapyAvatarSize = "sm" | "md" | "lg" | number;
export type CapyAvatarColor = "auto" | CapyBadgeVariant;

export type CapyAvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Nombre completo: de acá salen las iniciales y el color automático. */
  name?: string;
  /** Pisa las iniciales calculadas. */
  initials?: string;
  /** URL de imagen; si está, reemplaza a las iniciales. */
  src?: string;
  /** `sm` 28 · `md` 36 · `lg` 48, o un número con el tamaño exacto en px. */
  size?: CapyAvatarSize;
  /** `auto` elige un rol de forma determinística según `name`. */
  color?: CapyAvatarColor;
};

/** Orden fijo de los roles para el color automático (cambiarlo cambia los colores de todos). */
export const AVATAR_ROLES: ReadonlyArray<CapyBadgeVariant> = [
  "primary",
  "success",
  "info",
  "warning",
  "danger",
  "neutral"
];

/** Clases de un avatar. Pura y exportada. */
export const avatarClasses = ({
  size = "md",
  role,
  className = ""
}: {
  size?: CapyAvatarSize;
  role: CapyBadgeVariant;
  className?: string;
}): string =>
  [
    "capy-avatar",
    `capy-avatar--${role}`,
    typeof size === "string" && size !== "md" && `capy-avatar--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Avatar circular: imagen o iniciales sobre el color subtle del rol. */
export function CapyAvatar({
  name = "",
  initials,
  src,
  size = "md",
  color = "auto",
  className,
  style,
  ...rest
}: CapyAvatarProps) {
  const role =
    color === "auto" ? (AVATAR_ROLES[colorIndexFrom(name, AVATAR_ROLES.length)] ?? "neutral") : color;
  const px = typeof size === "number" ? size : undefined;
  const sizeStyle: CSSProperties | undefined =
    px === undefined ? style : { width: px, height: px, fontSize: Math.round(px * 0.38), ...style };
  return (
    <span
      className={avatarClasses({ size, role, className })}
      style={sizeStyle}
      role={src ? undefined : "img"}
      aria-label={src ? undefined : name || undefined}
      {...rest}
    >
      {src ? <img src={src} alt={name} /> : (initials ?? initialsFrom(name))}
    </span>
  );
}

export default CapyAvatar;
