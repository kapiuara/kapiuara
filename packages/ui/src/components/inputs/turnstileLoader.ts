import type { KapiTurnstileApi } from "./turnstileLogic";
import { TURNSTILE_SCRIPT_SRC } from "./turnstileLogic";

// Loads Cloudflare's script once per page. The promise is shared by every instance (and by
// StrictMode's double mount); a failure clears it and removes the tag so a retry starts clean.

const SCRIPT_ATTR = "data-kapi-turnstile";

type WithTurnstile = { turnstile?: KapiTurnstileApi };

let pending: Promise<KapiTurnstileApi> | null = null;

const current = (): KapiTurnstileApi | undefined => (globalThis as WithTurnstile).turnstile;

export const loadTurnstile = (): Promise<KapiTurnstileApi> => {
  const ready = current();
  if (ready) return Promise.resolve(ready);
  if (typeof document === "undefined") return Promise.reject(new Error("Turnstile needs a browser"));
  if (pending) return pending;

  pending = new Promise<KapiTurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute(SCRIPT_ATTR, "");
    script.onload = () => {
      const api = current();
      if (api) resolve(api);
      else fail(new Error("Turnstile loaded without window.turnstile"));
    };
    script.onerror = () => fail(new Error("Turnstile script failed to load"));
    const fail = (error: Error) => {
      script.remove();
      pending = null;
      reject(error);
    };
    document.head.appendChild(script);
  });
  return pending;
};

/** Tests only: forget the shared promise and the script tag. */
export const resetTurnstileLoader = (): void => {
  pending = null;
  document.querySelectorAll(`script[${SCRIPT_ATTR}]`).forEach((s) => s.remove());
};
