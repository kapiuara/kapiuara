import type { ComponentType } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import type { KapiTone } from "./tone";

/** Los cuatro tonos de estado que tienen ícono propio (aviso, nota de documentación). */
export type KapiStatusTone = Extract<KapiTone, "info" | "success" | "warning" | "danger">;

/**
 * Ícono por tono de estado. Interno: lo comparten `KapiAlert` y `KapiCallout` para que un aviso y
 * una nota del mismo tono se reconozcan por el mismo dibujo.
 */
export const STATUS_TONE_ICONS: Record<KapiStatusTone, ComponentType<LucideProps>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle
};
