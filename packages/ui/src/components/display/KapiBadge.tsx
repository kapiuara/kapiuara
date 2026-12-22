import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import {
  isFamilyTone,
  isKapiTone,
  type KapiBadgeAppearance,
  type KapiTone,
  type KapiToneName
} from "../tone";
import "./KapiBadge.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { BADGE_SLOTS } from "./badgeSlots";
import type { KapiSize } from "../scaleLogic";

/** Partes de `KapiBadge` que acepta `classNames` (`root`, `dot`). */
export type KapiBadgeClassNames = KapiClassNames<"badge">;

export type { KapiBadgeAppearance } from "../tone";
/** Un paso de la escala compartida. */
export type KapiBadgeSize = KapiSize;

export type KapiBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` del badge. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /**
   * Rol semántico (color): un `KapiTone` o una familia propia de la app (`toneFamilies`).
   * `neutral` es el gris calmo por defecto.
   */
  tone?: KapiToneName | undefined;
  /**
   * Forma: `subtle` = fondo suave + borde; `solid` = color pleno con texto `-fg`; `plain` = sin
   * pastilla, texto en tinta y sólo el punto (`dot`) o el ícono (`icon`) en el color del tono: un
   * estado en línea con su etiqueta (vigencia, firma, estado de un servicio).
   */
  variant?: KapiBadgeAppearance | undefined;
  /** Tamaño: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiBadgeSize | undefined;
  /** Punto de color a la izquierda. */
  dot?: boolean | undefined;
  /**
   * Hace latir el punto (`dot`): algo que está pasando AHORA (un examen en curso, un servicio en
   * vivo). Sin `dot` no hace nada. Con movimiento reducido el punto queda quieto.
   */
  pulse?: boolean | undefined;
  /** Ícono a la izquierda (decorativo: el texto dice el estado). Con `plain` toma el color del tono. */
  icon?: ReactNode;
  /** Contenido del badge (texto corto o número). */
  children?: ReactNode;
  /**
   * Deja partir el texto en líneas cuando no entra en su ancho (pantallas angostas, estados largos),
   * en vez de quedar en una sola línea recortada por el contenedor.
   */
  wrap?: boolean | undefined;
  /** Clases por parte (`root`, `dot`). Se suman a las propias. */
  classNames?: KapiBadgeClassNames | undefined;
};

/** Clases de un badge. Pura y exportada: es lo que se testea (no el markup). */
export const badgeClasses = ({
  tone,
  variant = "subtle",
  size = "md",
  pulse = false,
  wrap = false,
  className = ""
}: Pick<KapiBadgeProps, "variant" | "tone" | "size" | "pulse" | "wrap" | "className"> = {}): string => {
  // Una familia propia no es un `KapiTone`: va por `kapi-badge--family` y sus variables locales.
  const family = isFamilyTone(tone);
  const color: KapiTone = family || !isKapiTone(tone) ? "neutral" : tone;
  return [
    "kapi-badge",
    family ? "kapi-badge--family" : `kapi-badge--${color}`,
    variant === "solid" && "kapi-badge--solid",
    variant === "plain" && "kapi-badge--plain",
    `kapi-badge--${size}`,
    pulse && "kapi-badge--pulse",
    wrap && "kapi-badge--wrap",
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
  pulse = false,
  wrap = false,
  icon,
  className,
  classNames,
  style,
  children,
  ...rest
}: KapiBadgeProps) {
  // Una familia sin registrar vuelve como `undefined` (el neutral) y avisa en desarrollo.
  const family = useToneLook("KapiBadge", tone);
  return (
    <span
      {...slot(
        BADGE_SLOTS,
        "root",
        classNames,
        badgeClasses({ tone: family.tone, variant, size, pulse: pulse && dot, wrap, className })
      )}
      style={family.style ? { ...family.style, ...style } : style}
      /*
       * `{...rest}` va ÚLTIMO acá a propósito, y no por la regla general de passthrough: un
       * componente que monta un `KapiBadge` como su PROPIA parte (`KapiCountdown` lo hace) le pasa su
       * `data-slot` por acá, y un elemento lleva un solo `data-slot`: tiene que ganar el del
       * contenedor, que es el que contesta qué componente dibujó el elemento. Es la misma excepción
       * deliberada que documenta la cabecera de `slotCatalog.ts` para `KapiViewport`.
       */
      {...rest}
    >
      {dot && <span {...slot(BADGE_SLOTS, "dot", classNames)} aria-hidden />}
      {icon != null && (
        <span {...slot(BADGE_SLOTS, "icon", classNames)} aria-hidden>
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
