// Lógica pura de CapyOfflineBanner (sin React).

/** `hidden`: no se muestra · `offline`: sin conexión · `restored`: aviso breve al volver. */
export type OfflineBannerPhase = "hidden" | "offline" | "restored";

/** Duración por defecto del aviso "Conexión restablecida" (ms). */
export const DEFAULT_RESTORED_DURATION = 3000;

/**
 * Próxima fase ante el estado de conexión. Sin conexión siempre `offline`; al volver, `restored`
 * (o `hidden` si el aviso está apagado). `restored` → `hidden` lo hace el timer del componente.
 */
export const nextOfflineBannerPhase = (
  phase: OfflineBannerPhase,
  online: boolean,
  showRestored: boolean
): OfflineBannerPhase => {
  if (!online) return "offline";
  if (phase === "offline") return showRestored ? "restored" : "hidden";
  return phase;
};

export const offlineBannerClasses = (phase: OfflineBannerPhase, className?: string): string =>
  ["capy-offline-banner", `capy-offline-banner--${phase}`, className].filter(Boolean).join(" ");
