import { useEffect, useState, type HTMLAttributes } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useLabels } from "../locale/CapyLocaleProvider";
import {
  DEFAULT_RESTORED_DURATION,
  nextOfflineBannerPhase,
  offlineBannerClasses,
  type CapyOfflineBannerPhase
} from "./offlineBannerLogic";
import "./CapyOfflineBanner.css";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyOfflineBannerLabels = { offline: string; restored: string };

export const DEFAULT_OFFLINE_BANNER_LABELS: CapyOfflineBannerLabels = {
  offline: "Sin conexión. Los cambios se guardarán cuando vuelva la conexión.",
  restored: "Conexión restablecida."
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la barra; `role="status"` es propio. */
export type CapyOfflineBannerProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Fuerza el estado sin conexión (demo, tests o una verificación propia contra el servidor). */
  forceOffline?: boolean;
  /** Mostrar el aviso breve "Conexión restablecida" al volver. Default true. */
  showRestored?: boolean;
  /** Cuánto dura el aviso de conexión restablecida (ms). Default 3000. */
  restoredDuration?: number;
  /** Textos fijos (clave `offlineBanner`). */
  labels?: CapyLabelsOverride<CapyOfflineBannerLabels> | undefined;
};

/**
 * Barra flotante y discreta que avisa cuando se pierde la conexión (eventos `online`/`offline`
 * vía `useOnlineStatus`). Con conexión no renderiza nada; al volver muestra un aviso breve.
 * Montala una vez, dentro de `.capy-suave` (p. ej. en `overlays` de CapyShell).
 */
export const CapyOfflineBanner = ({
  forceOffline = false,
  showRestored = true,
  restoredDuration = DEFAULT_RESTORED_DURATION,
  labels,
  className,
  ...rest
}: CapyOfflineBannerProps) => {
  const status = useOnlineStatus();
  const tx = useLabels("offlineBanner", DEFAULT_OFFLINE_BANNER_LABELS, labels);
  const online = status.online && !forceOffline;
  const [phase, setPhase] = useState<CapyOfflineBannerPhase>(() => (online ? "hidden" : "offline"));

  useEffect(() => {
    setPhase((p) => nextOfflineBannerPhase(p, online, showRestored));
  }, [online, showRestored]);

  useEffect(() => {
    if (phase !== "restored") return undefined;
    const t = setTimeout(() => setPhase("hidden"), restoredDuration);
    return () => clearTimeout(t);
  }, [phase, restoredDuration]);

  if (phase === "hidden") return null;
  const Icon = phase === "offline" ? WifiOff : Wifi;
  return (
    <div {...rest} className={offlineBannerClasses(phase, className)} role="status" aria-live="polite">
      <Icon className="capy-offline-banner__icon" size={16} strokeWidth={2.2} aria-hidden="true" />
      <span className="capy-offline-banner__text">{phase === "offline" ? tx.offline : tx.restored}</span>
    </div>
  );
};
