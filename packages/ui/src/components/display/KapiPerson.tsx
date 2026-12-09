import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { KapiAvatar, type KapiAvatarSize, type KapiAvatarTone } from "./KapiAvatar";
import { PERSON_SLOTS } from "./personSlots";
import "./KapiPerson.css";

/** Partes de `KapiPerson` que acepta `classNames`. */
export type KapiPersonClassNames = KapiClassNames<"person">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<span>` raíz. */
export type KapiPersonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Nombre completo: se muestra y de él salen las iniciales (salvo `initials`) y el color del avatar. */
  name: string;
  /**
   * Iniciales propias del avatar, en lugar de las que salen del nombre: para un nombre compuesto o
   * con partículas («María José de la Torre» → `"MT"`) o las que la persona ya usa en el sistema.
   * Se muestran tal cual; el color sigue saliendo del nombre.
   */
  initials?: string | undefined;
  /** Línea de abajo, en gris: el correo, el cargo, la unidad. */
  detail?: ReactNode;
  /** Foto del avatar; sin ella, las iniciales. */
  src?: string | undefined;
  /**
   * Tamaño del avatar (`xs` … `xl` o px). El texto no cambia de tamaño.
   * @default "md"
   */
  avatarSize?: KapiAvatarSize | undefined;
  /** Color del avatar; `auto` lo saca del nombre. @default "auto" */
  tone?: KapiAvatarTone | undefined;
  /** Clases por parte: `classNames={{ detail: "mi-detalle" }}`. Se suman a las propias. */
  classNames?: KapiPersonClassNames | undefined;
  /** Ref al `<span>` raíz. */
  ref?: Ref<HTMLSpanElement> | undefined;
};

/**
 * Una persona: avatar, nombre y una línea de detalle (correo, cargo). Para la celda de una tabla o
 * una lista. El avatar es decorativo (`aria-hidden`): el nombre ya está en texto al lado, y leerlo dos
 * veces no ayuda. Es contenido de frase (`<span>`), así que entra en un botón o un enlace.
 *
 * ```tsx
 * <KapiPerson name="Ana Pérez" detail="ana.perez@example.org" />
 * ```
 */
export function KapiPerson({
  name,
  initials,
  detail,
  src,
  avatarSize = "md",
  tone = "auto",
  classNames,
  className,
  ref,
  ...rest
}: KapiPersonProps) {
  return (
    <span {...rest} ref={ref} {...slot(PERSON_SLOTS, "root", classNames, className)}>
      <KapiAvatar
        {...slot(PERSON_SLOTS, "avatar", classNames)}
        name={name}
        size={avatarSize}
        tone={tone}
        aria-hidden="true"
        {...(src !== undefined ? { src } : {})}
        {...(initials !== undefined ? { initials } : {})}
      />
      <span {...slot(PERSON_SLOTS, "text", classNames)}>
        <span {...slot(PERSON_SLOTS, "name", classNames)}>{name}</span>
        {detail != null && <span {...slot(PERSON_SLOTS, "detail", classNames)}>{detail}</span>}
      </span>
    </span>
  );
}
