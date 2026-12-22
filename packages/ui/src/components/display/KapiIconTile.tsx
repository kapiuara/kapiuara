import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLook } from "../../hooks/useToneFamilies";
import type { KapiFamilyTone } from "../tone";
import {
  iconTileClasses,
  iconTileRadiusPx,
  iconTileSizePx,
  type KapiIconTileSize,
  type KapiIconTileTone
} from "./iconTileLogic";
import "./KapiIconTile.css";

export type { KapiIconTileSize, KapiIconTileTone };

export type KapiIconTileProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` raíz del recuadro. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** The icon (e.g. a lucide element). Decorative unless `aria-label` is given. */
  icon: ReactNode;
  /** Rol semántico que define el color del fondo y del ícono. */
  tone?: KapiIconTileTone | KapiFamilyTone | undefined;
  /** Softer `*-bg` fill with a tone-colored icon, instead of the solid fill. */
  soft?: boolean | undefined;
  /** `xs` 28 · `sm` 36 · `md` 48 · `lg` 56 · `xl` 72, or an exact px number. */
  size?: KapiIconTileSize | undefined;
};

/** Rounded square holding an icon. Solid by default so it survives dark mode (tokens do the rest). */
export function KapiIconTile({
  icon,
  tone = "primary",
  soft = false,
  size = "md",
  className,
  style,
  "aria-label": ariaLabel,
  ...rest
}: KapiIconTileProps) {
  // Una familia registrada llega como variables locales; una sin registrar avisa y cae al default.
  const family = useToneLook("KapiIconTile", tone);
  const px = iconTileSizePx(size);
  const tileStyle: CSSProperties = {
    width: px,
    height: px,
    borderRadius: iconTileRadiusPx(px),
    ["--kapi-icontile-icon" as string]: `${Math.round(px * 0.5)}px`,
    ...family.style,
    // El `style` del consumidor va último: gana sobre el de la familia.
    ...style
  };
  return (
    <span
      className={iconTileClasses({ tone: family.tone, soft, className })}
      style={tileStyle}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      {...rest}
    >
      {icon}
    </span>
  );
}
