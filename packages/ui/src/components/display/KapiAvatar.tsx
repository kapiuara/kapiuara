import type { CSSProperties, HTMLAttributes } from "react";
import { colorIndexFrom, initialsFrom } from "./avatarLogic";
import type { KapiBadgeVariant } from "./KapiBadge";
import "./display.css";

export type KapiAvatarSize = "sm" | "md" | "lg" | number;
export type KapiAvatarColor = "auto" | KapiBadgeVariant;

export type KapiAvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Nombre completo: de acá salen las iniciales y el color automático. */
  name?: string;
  /** Pisa las iniciales calculadas. */
  initials?: string;
  /** URL de imagen; si está, reemplaza a las iniciales. */
  src?: string;
  /** `sm` 28 · `md` 36 · `lg` 48, o un número con el tamaño exacto en px. */
  size?: KapiAvatarSize;
  /** `auto` elige un rol de forma determinística según `name`. */
  color?: KapiAvatarColor;
};

/** Orden fijo de los roles para el color automático (cambiarlo cambia los colores de todos). */
export const AVATAR_ROLES: ReadonlyArray<KapiBadgeVariant> = [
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
  size?: KapiAvatarSize | undefined;
  role: KapiBadgeVariant;
  className?: string | undefined;
}): string =>
  [
    "kapi-avatar",
    `kapi-avatar--${role}`,
    typeof size === "string" && size !== "md" && `kapi-avatar--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Avatar circular: imagen o iniciales sobre el color subtle del rol. */
export function KapiAvatar({
  name = "",
  initials,
  src,
  size = "md",
  color = "auto",
  className,
  style,
  ...rest
}: KapiAvatarProps) {
  const role =
    color === "auto" ? (AVATAR_ROLES[colorIndexFrom(name, AVATAR_ROLES.length)] ?? "neutral") : color;
  /* `role="img"` saca el texto del árbol de accesibilidad: sin rótulo, las iniciales se ven pero
     no se leen y axe lo marca como imagen sin alternativa (`role-img-alt`, seria). El mejor rótulo
     es el nombre completo; si no hay, las iniciales que se muestran; y si no hay nada que decir, el
     avatar no se declara imagen y su texto se lee como texto. */
  const label = name || initials || "";
  const px = typeof size === "number" ? size : undefined;
  const sizeStyle: CSSProperties | undefined =
    px === undefined ? style : { width: px, height: px, fontSize: Math.round(px * 0.38), ...style };
  return (
    <span
      className={avatarClasses({ size, role, className })}
      style={sizeStyle}
      role={src || !label ? undefined : "img"}
      aria-label={src || !label ? undefined : label}
      {...rest}
    >
      {src ? <img src={src} alt={name} /> : (initials ?? initialsFrom(name))}
    </span>
  );
}
