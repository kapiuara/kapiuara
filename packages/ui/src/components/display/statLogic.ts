import type { CapyIconTileTone } from "./iconTileLogic";

export type CapyStatTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/** Clases de una tarjeta KPI: reutiliza `.capy-card .capy-statcard`; el tono sólo tiñe el valor/nota. */
export const statClasses = ({
  tone = "neutral",
  hasIcon = false,
  className = ""
}: {
  tone?: CapyStatTone | undefined;
  hasIcon?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "capy-card",
    "capy-statcard",
    tone !== "neutral" && `capy-statcard--${tone}`,
    hasIcon && "capy-statcard--icon",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Tono del tile: el explícito, si no el del stat (neutral → primary). */
export const statIconTone = (tone: CapyStatTone = "neutral", iconTone?: CapyIconTileTone): CapyIconTileTone =>
  iconTone ?? (tone === "neutral" ? "primary" : tone);
