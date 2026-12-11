// Pure helpers of KapiTurnstile (no React, no DOM): the script URL, the widget options and the
// heights the widget reserves so the page does not jump when it appears.

/** Cloudflare's explicit-render script. `render=explicit` stops it from scanning the page. */
export const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export type KapiTurnstileTheme = "auto" | "light" | "dark";
export type KapiTurnstileWidgetSize = "normal" | "flexible" | "compact";
export type KapiTurnstileAppearance = "always" | "execute" | "interaction-only";

/** The slice of `window.turnstile` this component uses. */
export type KapiTurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string | undefined;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

/** Height (px) the widget host reserves, so nothing jumps when the iframe appears. */
export const reservedHeight = (size: KapiTurnstileWidgetSize, appearance: KapiTurnstileAppearance): number =>
  appearance !== "always" ? 0 : size === "compact" ? 120 : 65;

/** `auto` follows the active kapi theme; an explicit `light`/`dark` wins. */
export const resolveTurnstileTheme = (theme: KapiTurnstileTheme, kapiTheme: "light" | "dark") =>
  theme === "auto" ? kapiTheme : theme;

export type TurnstileRenderInput = {
  siteKey: string;
  action: string | undefined;
  theme: "light" | "dark";
  language: string;
  size: KapiTurnstileWidgetSize;
  appearance: KapiTurnstileAppearance;
};

/** Options for `turnstile.render` (Managed mode: the widget decides if it needs interaction). */
export const buildRenderOptions = (input: TurnstileRenderInput): Record<string, unknown> => ({
  sitekey: input.siteKey,
  ...(input.action !== undefined ? { action: input.action } : {}),
  theme: input.theme,
  language: input.language,
  size: input.size,
  appearance: input.appearance,
  // `manual`: an expired token shows the widget's own refresh button, in step with our message.
  "refresh-expired": "manual"
});

/** What the status line shows. `loading` and `ready` show nothing. */
export type KapiTurnstileStatus = "loading" | "ready" | "load-error" | "widget-error" | "expired";

export const isErrorStatus = (status: KapiTurnstileStatus): boolean =>
  status === "load-error" || status === "widget-error";
