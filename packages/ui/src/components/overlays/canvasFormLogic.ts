/** Anything with a `then` is treated as an async result. */
export const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && typeof (value as { then?: unknown }).then === "function";

export type RunSubmitHooks = {
  /** Called right before an async submit starts (never for a sync handler). */
  onStart: () => void;
  /** Called when an async submit settles, whether it resolved or rejected. */
  onEnd: () => void;
  /** Receives a rejection. When omitted the rejection is re-thrown to the caller. */
  onError?: ((error: unknown) => void) | undefined;
};

/**
 * Runs a submit handler and reports the async lifecycle.
 * - Sync handler: neither `onStart` nor `onEnd` fire (no flicker of the busy state).
 * - Async handler: `onStart` fires first, `onEnd` always fires once it settles.
 * - Rejection: goes to `onError` if given, otherwise it is re-thrown after `onEnd`.
 * A synchronous throw is handled like a rejection.
 */
export const runSubmit = async (handler: () => unknown, hooks: RunSubmitHooks): Promise<void> => {
  let started = false;
  try {
    const result = handler();
    if (!isThenable(result)) return;
    started = true;
    hooks.onStart();
    await result;
  } catch (error) {
    if (!hooks.onError) throw error;
    hooks.onError(error);
  } finally {
    if (started) hooks.onEnd();
  }
};
