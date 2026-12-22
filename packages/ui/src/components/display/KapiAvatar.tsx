import { useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { colorIndexFrom, initialsFrom } from "./avatarLogic";
import { useToneLook } from "../../hooks/useToneFamilies";
import { isFamilyTone, type KapiFamilyTone, type KapiTone } from "../tone";
import "./KapiAvatar.css";
import type { KapiSize } from "../scaleLogic";

/** Un paso de la escala compartida (`xs` 20 · `sm` 28 · `md` 36 · `lg` 48 · `xl` 64) o px. */
export type KapiAvatarSize = KapiSize | number;
/** Tono de un avatar: `auto` (según el nombre), un `KapiTone` o una familia propia de la app. */
export type KapiAvatarTone = "auto" | KapiTone | KapiFamilyTone;

export type KapiAvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` raíz del avatar. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Nombre completo: de acá salen las iniciales y el color automático. */
  name?: string | undefined;
  /** Pisa las iniciales calculadas. */
  initials?: string | undefined;
  /** URL de imagen; si está, reemplaza a las iniciales. */
  src?: string | undefined;
  /**
   * Ícono en lugar de las iniciales, para lo que no es una persona (un grupo, un sistema, un edificio).
   * Escala con `size`. Es decorativo: el nombre accesible sigue saliendo de `name`. Con `src`, la imagen
   * gana, y si falla se ve el ícono.
   */
  icon?: ReactNode;
  /** `xs` 20 · `sm` 28 · `md` 36 · `lg` 48 · `xl` 64, o un número con el tamaño exacto en px. */
  size?: KapiAvatarSize | undefined;
  /** Color por rol; `auto` elige uno de forma determinística según `name`. @default "auto" */
  tone?: KapiAvatarTone | undefined;
};

/** Orden fijo de los roles para el color automático (cambiarlo cambia los colores de todos). */
export const AVATAR_ROLES: ReadonlyArray<KapiTone> = [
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
  family = false,
  className = ""
}: {
  size?: KapiAvatarSize | undefined;
  role: KapiTone;
  /** El color sale de una familia de la app: va por `--family`, que lee los slots locales. */
  family?: boolean | undefined;
  className?: string | undefined;
}): string =>
  [
    "kapi-avatar",
    family ? "kapi-avatar--family" : `kapi-avatar--${role}`,
    typeof size === "string" && `kapi-avatar--${size}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Avatar circular: imagen, ícono o iniciales (en ese orden) sobre el color subtle del rol. */
export function KapiAvatar({
  name = "",
  initials,
  src,
  icon,
  size = "md",
  tone = "auto",
  className,
  style,
  ...rest
}: KapiAvatarProps) {
  /* Qué `src` falló, no un booleano: con un booleano, una imagen rota dejaría al avatar en
     iniciales para siempre, incluso después de que el consumidor pase otra URL (un usuario que se
     cambia la foto). Guardando la URL, un `src` distinto se reintenta solo. */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  /* La imagen se dibuja sólo si hay `src` Y no es el que falló. Todo lo que antes miraba `src`
     mira esto, el `role` y el `aria-label` incluidos: caer a iniciales conservando el `role="img"`
     del caso con imagen dejaría iniciales sin rótulo, que es exactamente la violación seria que
     explica el comentario de más abajo. */
  const showingImage = src !== undefined && src !== "" && src !== failedSrc;
  const picked = tone;
  /* `auto` es un nombre reservado, así que nunca es una familia; se saca antes para que el resolver
     no lo reclame. */
  const family = isFamilyTone(picked);
  const look = useToneLook("KapiAvatar", family ? picked : undefined);
  /* El rol se calcula aunque haya familia, y no es una rama muerta: con una familia REGISTRADA no
     se usa (la clase pasa a ser `--family` y el color sale de los slots), pero una SIN registrar
     vuelve `undefined` del resolver y el avatar tiene que caer en su default, que es `auto` —el
     color sacado del nombre—, no quedar transparente. */
  const role =
    family || picked === "auto"
      ? (AVATAR_ROLES[colorIndexFrom(name, AVATAR_ROLES.length)] ?? "neutral")
      : picked;
  /* `role="img"` saca el texto del árbol de accesibilidad: sin rótulo, las iniciales se ven pero
     no se leen y axe lo marca como imagen sin alternativa (`role-img-alt`, seria). El mejor rótulo
     es el nombre completo; si no hay, las iniciales que se muestran; y si no hay nada que decir, el
     avatar no se declara imagen y su texto se lee como texto. */
  const label = name || initials || "";
  const px = typeof size === "number" ? size : undefined;
  const ownStyle: CSSProperties | undefined =
    px === undefined ? style : { width: px, height: px, fontSize: Math.round(px * 0.38), ...style };
  const sizeStyle = look.style ? { ...look.style, ...ownStyle } : ownStyle;
  return (
    <span
      className={avatarClasses({ size, role, family: look.style !== undefined, className })}
      style={sizeStyle}
      role={showingImage || !label ? undefined : "img"}
      aria-label={showingImage || !label ? undefined : label}
      {...rest}
    >
      {showingImage ? (
        <img src={src} alt={name} onError={() => setFailedSrc(src ?? null)} />
      ) : icon != null && icon !== false ? (
        <span className="kapi-avatar__icon" aria-hidden="true">
          {icon}
        </span>
      ) : (
        (initials ?? initialsFrom(name))
      )}
    </span>
  );
}
