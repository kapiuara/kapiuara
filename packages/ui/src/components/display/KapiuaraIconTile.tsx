import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import {
  iconTileClasses,
  iconTileRadiusPx,
  iconTileSizePx,
  type KapiuaraIconTileSize,
  type KapiuaraIconTileTone
} from "./iconTileLogic";
import "./display.css";

export type { KapiuaraIconTileSize, KapiuaraIconTileTone };

export type KapiuaraIconTileProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** The icon (e.g. a lucide element). Decorative unless `aria-label` is given. */
  icon: ReactNode;
  /** Rol semántico que define el color del fondo y del ícono. */
  tone?: KapiuaraIconTileTone;
  /** Softer `*-bg` fill with a tone-colored icon, instead of the solid fill. */
  soft?: boolean;
  /** `sm` 36 · `md` 48 · `lg` 56, or an exact px number. */
  size?: KapiuaraIconTileSize;
};

/** Rounded square holding an icon. Solid by default so it survives dark mode (tokens do the rest). */
export function KapiuaraIconTile({
  icon,
  tone = "primary",
  soft = false,
  size = "md",
  className,
  style,
  "aria-label": ariaLabel,
  ...rest
}: KapiuaraIconTileProps) {
  const px = iconTileSizePx(size);
  const tileStyle: CSSProperties = {
    width: px,
    height: px,
    borderRadius: iconTileRadiusPx(px),
    ["--kapiuara-icontile-icon" as string]: `${Math.round(px * 0.5)}px`,
    ...style
  };
  return (
    <span
      className={iconTileClasses({ tone, soft, className })}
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
