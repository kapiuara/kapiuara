// Lógica pura de CapyOfflineBanner (sin React).

/** `hidden`: no se muestra · `offline`: sin conexión · `restored`: aviso breve al volver. */
export type CapyOfflineBannerPhase = "hidden" | "offline" | "restored";

/** Duración por defecto del aviso "Conexión restablecida" (ms). */
export const DEFAULT_RESTORED_DURATION = 3000;

/**
 * Próxima fase ante el estado de conexión. Sin conexión siempre `offline`; al volver, `restored`
 * (o `hidden` si el aviso está apagado). `restored` → `hidden` lo hace el timer del componente.
 */
export const nextOfflineBannerPhase = (
  phase: CapyOfflineBannerPhase,
  online: boolean,
  showRestored: boolean
): CapyOfflineBannerPhase => {
  if (!online) return "offline";
  if (phase === "offline") return showRestored ? "restored" : "hidden";
  return phase;
};

export const offlineBannerClasses = (phase: CapyOfflineBannerPhase, className?: string): string =>
  ["capy-offline-banner", `capy-offline-banner--${phase}`, className].filter(Boolean).join(" ");
