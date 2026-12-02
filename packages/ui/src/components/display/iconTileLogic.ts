import { isFamilyTone, type KapiFamilyTone, type KapiTone } from "../tone";
import type { KapiSize } from "../scaleLogic";

export type KapiIconTileTone = KapiTone;
/** A step of the shared scale (`xs` 28 · `sm` 36 · `md` 48 · `lg` 56 · `xl` 72) or px. */
export type KapiIconTileSize = KapiSize | number;

const SIZE_PX = { xs: 28, sm: 36, md: 48, lg: 56, xl: 72 } as const;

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
  tone?: KapiIconTileTone | KapiFamilyTone | undefined;
  soft?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-icontile",
    // Una familia propia de la app NO es un tono de la librería: va por su clase `--family` y sus
    // variables locales. Sin esto emitía `kapi-icontile--<nombre>`, que no existe en ningún CSS: la
    // familia se aceptaba y no pintaba nada.
    isFamilyTone(tone) ? "kapi-icontile--family" : `kapi-icontile--${tone}`,
    soft && "kapi-icontile--soft",
    className
  ]
    .filter(Boolean)
    .join(" ");
