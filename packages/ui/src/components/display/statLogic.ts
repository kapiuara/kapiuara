import type { KapiIconTileTone } from "./iconTileLogic";
import { isFamilyTone, type KapiFamilyTone } from "../tone";

export type KapiStatTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/** Clases de una tarjeta KPI: reutiliza `.kapi-card .kapi-statcard`; el tono sólo tiñe el valor/nota. */
export const statClasses = ({
  tone = "neutral",
  hasIcon = false,
  className = ""
}: {
  tone?: KapiStatTone | KapiFamilyTone | undefined;
  hasIcon?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-card",
    "kapi-statcard",
    // Una familia propia de la app NO es un tono de la librería: va por su clase `--family` y sus
    // variables locales. Sin esto emitía `kapi-statcard--<nombre>`, que no existe en ningún CSS: la
    // familia se aceptaba y no pintaba nada.
    isFamilyTone(tone) ? "kapi-statcard--family" : tone !== "neutral" && `kapi-statcard--${tone}`,
    hasIcon && "kapi-statcard--icon",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Tono del tile: el explícito, si no el del stat (neutral → primary). */
export const statIconTone = (tone: KapiStatTone = "neutral", iconTone?: KapiIconTileTone): KapiIconTileTone =>
  iconTone ?? (tone === "neutral" ? "primary" : tone);
