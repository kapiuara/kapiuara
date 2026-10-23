import type { KapiIconTileTone } from "./iconTileLogic";

export type KapiStatTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/** Clases de una tarjeta KPI: reutiliza `.kapi-card .kapi-statcard`; el tono sólo tiñe el valor/nota. */
export const statClasses = ({
  tone = "neutral",
  hasIcon = false,
  className = ""
}: {
  tone?: KapiStatTone | undefined;
  hasIcon?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-card",
    "kapi-statcard",
    tone !== "neutral" && `kapi-statcard--${tone}`,
    hasIcon && "kapi-statcard--icon",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Tono del tile: el explícito, si no el del stat (neutral → primary). */
export const statIconTone = (tone: KapiStatTone = "neutral", iconTone?: KapiIconTileTone): KapiIconTileTone =>
  iconTone ?? (tone === "neutral" ? "primary" : tone);
