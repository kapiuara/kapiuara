/** Planificador de frames inyectable (tests): `requestAnimationFrame` en el navegador. */
export type FrameScheduler = {
  request: (cb: () => void) => number;
  cancel: (id: number) => void;
};

/** Función throttleada a un frame: `cancel` descarta lo pendiente, `flush` lo corre ya. */
export type RafThrottled<A extends unknown[]> = ((...args: A) => void) & {
  cancel: () => void;
  flush: () => void;
};

/** ~1 frame a 60 Hz: respaldo cuando no hay `requestAnimationFrame` (SSR, tests). */
const FALLBACK_FRAME_MS = 16;

const defaultScheduler = (): FrameScheduler =>
  typeof requestAnimationFrame === "function"
    ? { request: (cb) => requestAnimationFrame(cb), cancel: (id) => cancelAnimationFrame(id) }
    : {
        request: (cb) => setTimeout(cb, FALLBACK_FRAME_MS) as unknown as number,
        cancel: (id) => clearTimeout(id)
      };

/**
 * Coalesce las llamadas a `fn` en UNA por frame, con los últimos argumentos. Pensado para trabajo
 * disparado por scroll/resize/pointermove (lecturas de layout + escrituras de estilo o estado):
 * muchos eventos por frame → un solo recálculo justo antes de pintar.
 */
export const rafThrottle = <A extends unknown[]>(
  fn: (...args: A) => void,
  scheduler: FrameScheduler = defaultScheduler()
): RafThrottled<A> => {
  let frame: number | null = null;
  let lastArgs: A | null = null;

  const run = () => {
    frame = null;
    const args = lastArgs;
    lastArgs = null;
    if (args) fn(...args);
  };

  const throttled = ((...args: A) => {
    lastArgs = args;
    if (frame === null) frame = scheduler.request(run);
  }) as RafThrottled<A>;

  throttled.cancel = () => {
    if (frame !== null) scheduler.cancel(frame);
    frame = null;
    lastArgs = null;
  };

  throttled.flush = () => {
    if (frame === null) return;
    scheduler.cancel(frame);
    run();
  };

  return throttled;
};
