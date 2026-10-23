// Lógica pura de KapiOfflineBanner (sin React).

/** `hidden`: no se muestra · `offline`: sin conexión · `restored`: aviso breve al volver. */
export type KapiOfflineBannerPhase = "hidden" | "offline" | "restored";

/** Duración por defecto del aviso "Conexión restablecida" (ms). */
export const DEFAULT_RESTORED_DURATION = 3000;

/**
 * Próxima fase ante el estado de conexión. Sin conexión siempre `offline`; al volver, `restored`
 * (o `hidden` si el aviso está apagado). `restored` → `hidden` lo hace el timer del componente.
 */
export const nextOfflineBannerPhase = (
  phase: KapiOfflineBannerPhase,
  online: boolean,
  showRestored: boolean
): KapiOfflineBannerPhase => {
  if (!online) return "offline";
  if (phase === "offline") return showRestored ? "restored" : "hidden";
  return phase;
};

export const offlineBannerClasses = (phase: KapiOfflineBannerPhase, className?: string): string =>
  ["kapi-offline-banner", `kapi-offline-banner--${phase}`, className].filter(Boolean).join(" ");
