import { maxTransitionMs } from "./dialogUtils";

/**
 * Red de seguridad de una salida (ms que se suman a la duración medida del CSS). El cierre termina en
 * el `animationend`/`transitionend` del elemento; este margen solo cubre un evento que no llega
 * (pestaña en segundo plano, animación cancelada). Mismo rol que `TOAST_LEAVE_MS` en el toast.
 */
export const EXIT_SAFETY_MARGIN_MS = 100;

/** `open`: montado y visible · `closing`: `open` pasó a false, sigue montado animando la salida · `closed`: desmontado. */
export type ExitPhase = "open" | "closing" | "closed";

/** Fase siguiente según `open`. Abrir gana siempre (también reabriendo en pleno `closing`). */
export const nextExitPhase = (phase: ExitPhase, open: boolean): ExitPhase => {
  if (open) return "open";
  return phase === "open" ? "closing" : phase;
};

/** Las cuatro propiedades de `getComputedStyle` que definen cuánto dura una salida. */
export type ExitTiming = Pick<
  CSSStyleDeclaration,
  "animationDuration" | "animationDelay" | "transitionDuration" | "transitionDelay"
>;

/** Espera de la salida (ms): la mayor entre las animaciones y las transiciones del elemento. 0 = nada que esperar. */
export const exitWaitMs = (t: ExitTiming): number =>
  Math.max(
    maxTransitionMs(t.animationDuration || "0s", t.animationDelay || "0s"),
    maxTransitionMs(t.transitionDuration || "0s", t.transitionDelay || "0s")
  );
