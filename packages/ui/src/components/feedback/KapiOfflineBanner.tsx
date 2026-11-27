import { useEffect, useState, type HTMLAttributes, type Ref } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useLabels } from "../locale/KapiLocaleProvider";
import {
  DEFAULT_RESTORED_DURATION,
  nextOfflineBannerPhase,
  offlineBannerClasses,
  type KapiOfflineBannerPhase
} from "./offlineBannerLogic";
import "./KapiOfflineBanner.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { OFFLINE_BANNER_SLOTS } from "./offlineBannerSlots";

/** Partes de `KapiOfflineBanner` que acepta `classNames` (`root`, `icon`, `text`). */
export type KapiOfflineBannerClassNames = KapiClassNames<"offlineBanner">;

export type KapiOfflineBannerLabels = { offline: string; restored: string };

export const DEFAULT_OFFLINE_BANNER_LABELS: KapiOfflineBannerLabels = {
  offline: "Sin conexión. Los cambios se guardarán cuando vuelva la conexión.",
  restored: "Conexión restablecida."
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la barra; `role="status"` es propio. */
export type KapiOfflineBannerProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div>` raíz del banner. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `icon`, `text`). Se suman a las propias. */
  classNames?: KapiOfflineBannerClassNames | undefined;
  /** Fuerza el estado sin conexión (demo, tests o una verificación propia contra el servidor). */
  forceOffline?: boolean | undefined;
  /** Mostrar el aviso breve "Conexión restablecida" al volver. Default true. */
  showRestored?: boolean | undefined;
  /** Cuánto dura el aviso de conexión restablecida (ms). Default 3000. */
  restoredDuration?: number | undefined;
  /** Textos fijos (clave `offlineBanner`). */
  labels?: KapiLabelsOverride<KapiOfflineBannerLabels> | undefined;
};

/**
 * Barra flotante y discreta que avisa cuando se pierde la conexión (eventos `online`/`offline`
 * vía `useOnlineStatus`). Con conexión no renderiza nada; al volver muestra un aviso breve.
 * Montala una vez, dentro de `.kapi` (p. ej. en `overlays` de KapiShell).
 */
export const KapiOfflineBanner = ({
  forceOffline = false,
  showRestored = true,
  restoredDuration = DEFAULT_RESTORED_DURATION,
  labels,
  classNames,
  className,
  ...rest
}: KapiOfflineBannerProps) => {
  const status = useOnlineStatus();
  const tx = useLabels("offlineBanner", DEFAULT_OFFLINE_BANNER_LABELS, labels);
  const online = status.online && !forceOffline;
  const [phase, setPhase] = useState<KapiOfflineBannerPhase>(() => (online ? "hidden" : "offline"));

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
    <div
      {...rest}
      {...slot(OFFLINE_BANNER_SLOTS, "root", classNames, offlineBannerClasses(phase, className))}
      role="status"
      aria-live="polite"
    >
      <Icon
        {...slot(OFFLINE_BANNER_SLOTS, "icon", classNames)}
        size={16}
        strokeWidth={2.2}
        aria-hidden="true"
      />
      <span {...slot(OFFLINE_BANNER_SLOTS, "text", classNames)}>
        {phase === "offline" ? tx.offline : tx.restored}
      </span>
    </div>
  );
};
