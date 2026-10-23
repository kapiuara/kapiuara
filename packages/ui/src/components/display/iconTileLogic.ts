import type { KapiBadgeVariant } from "./KapiBadge";

export type KapiIconTileTone = KapiBadgeVariant;
export type KapiIconTileSize = "sm" | "md" | "lg" | number;

const SIZE_PX = { sm: 36, md: 48, lg: 56 } as const;

/** Tile edge in px; named sizes map to a fixed scale, numbers are clamped to >= 16. */
export const iconTileSizePx = (size: KapiIconTileSize = "md"): number =>
  typeof size === "number" ? Math.max(16, Math.round(size)) : SIZE_PX[size];

/** Corner radius that scales with the tile (about 27%, never below 8px). */
export const iconTileRadiusPx = (px: number): number => Math.max(8, Math.round(px * 0.27));

/** Classes of an icon tile. Pure and exported. */
export const iconTileClasses = ({
  tone = "primary",
  soft = false,
  className = ""
}: {
  tone?: KapiIconTileTone | undefined;
  soft?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  ["kapi-icontile", `kapi-icontile--${tone}`, soft && "kapi-icontile--soft", className]
    .filter(Boolean)
    .join(" ");
