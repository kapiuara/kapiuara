import type { KapiuaraIconTileTone } from "./iconTileLogic";

export type KapiuaraStatTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/** Clases de una tarjeta KPI: reutiliza `.kapiuara-card .kapiuara-statcard`; el tono sólo tiñe el valor/nota. */
export const statClasses = ({
  tone = "neutral",
  hasIcon = false,
  className = ""
}: {
  tone?: KapiuaraStatTone | undefined;
  hasIcon?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapiuara-card",
    "kapiuara-statcard",
    tone !== "neutral" && `kapiuara-statcard--${tone}`,
    hasIcon && "kapiuara-statcard--icon",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Tono del tile: el explícito, si no el del stat (neutral → primary). */
export const statIconTone = (
  tone: KapiuaraStatTone = "neutral",
  iconTone?: KapiuaraIconTileTone
): KapiuaraIconTileTone => iconTone ?? (tone === "neutral" ? "primary" : tone);
