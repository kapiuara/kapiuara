import { defineSlots } from "../slotsLogic";

/**
 * Parts of `turnstile` (see `slotCatalog.ts`).
 *
 * `widget` is the host Cloudflare draws into (it reserves its height); `status` is the live region
 * and is always in the DOM so a screen reader announces the message when it appears; `message` and
 * `retry` only exist while there is something to say.
 */
export const TURNSTILE_SLOTS = defineSlots("turnstile", {
  root: "kapi-turnstile",
  widget: "kapi-turnstile__widget",
  status: "kapi-turnstile__status",
  message: "kapi-turnstile__message",
  retry: "kapi-turnstile__retry"
} as const);
