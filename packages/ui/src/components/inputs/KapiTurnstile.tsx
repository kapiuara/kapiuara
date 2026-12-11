import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { HTMLAttributes, Ref } from "react";
import "./KapiTurnstile.css";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { loadTurnstile } from "./turnstileLoader";
import { TURNSTILE_SLOTS } from "./turnstileSlots";
import {
  buildRenderOptions,
  isErrorStatus,
  reservedHeight,
  resolveTurnstileTheme,
  type KapiTurnstileApi,
  type KapiTurnstileAppearance,
  type KapiTurnstileStatus,
  type KapiTurnstileTheme,
  type KapiTurnstileWidgetSize
} from "./turnstileLogic";

export type { KapiTurnstileAppearance, KapiTurnstileTheme, KapiTurnstileWidgetSize };

export type KapiTurnstileLabels = {
  /** Accessible name of the widget region. */
  region: string;
  /** The script did not load, or the widget failed. */
  loadError: string;
  /** Text of the retry button next to `loadError`. */
  retry: string;
  /** The token expired before it was used. */
  expired: string;
};

export const DEFAULT_TURNSTILE_LABELS: KapiTurnstileLabels = {
  region: "Verificación de seguridad",
  loadError: "No pudimos cargar la verificación de seguridad. Revisa tu conexión y vuelve a intentar.",
  retry: "Reintentar",
  expired: "La verificación venció. Vuelve a completarla."
};

export type KapiTurnstileClassNames = KapiClassNames<"turnstile">;

/** Imperative handle of a `KapiTurnstile`, through `handleRef`. */
export type KapiTurnstileHandle = {
  /**
   * Starts a new challenge (a token is single-use: call it after a failed submit). Also clears the
   * expired/error message. It does not call `onExpire`: the caller asked for it. If the script never
   * loaded, it tries to load it again.
   */
  reset: () => void;
};

export type KapiTurnstileProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onError"> & {
  /** The public site key of the Turnstile widget (never the secret key). */
  siteKey: string;
  /** A fresh token: send it to your server, which validates it with Cloudflare (siteverify). */
  onToken?: ((token: string) => void) | undefined;
  /** The token is no longer valid (it expired, or the widget was re-rendered): clear it from your state. */
  onExpire?: (() => void) | undefined;
  /** The script or the widget failed. `code` is Cloudflare's error code when there is one. */
  onError?: ((code?: string) => void) | undefined;
  /** Free label (a-z, 0-9, `-`, `_`) that shows up in Cloudflare's analytics and in the siteverify reply. */
  action?: string | undefined;
  /** `auto` follows the kapi theme (light/dark); `light` and `dark` force one. Changing it re-renders the widget. @default "auto" */
  theme?: KapiTurnstileTheme | undefined;
  /** Language of the widget (`es`, `en`, `auto`…). @default "es" */
  language?: string | undefined;
  /** Widget size. `flexible` fills the container width (min 300×65), `normal` is 300×65, `compact` 150×140. See https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/ @default "flexible" */
  widgetSize?: KapiTurnstileWidgetSize | undefined;
  /** When the widget shows. With `execute` or `interaction-only` no height is reserved. @default "always" */
  appearance?: KapiTurnstileAppearance | undefined;
  /** Changing it resets the widget (same as `handleRef.current.reset()`), e.g. a submit counter. */
  resetKey?: string | number | undefined;
  /** Receives `{ reset }`. `ref` stays on the root `<div>`, like every other component. */
  handleRef?: Ref<KapiTurnstileHandle> | undefined;
  /** Texts (key `turnstile`): `region`, `loadError`, `retry`, `expired`. */
  labels?: KapiLabelsOverride<KapiTurnstileLabels> | undefined;
  /** Class per part (`root`, `widget`, `status`, `message`, `retry`). They add to the own ones. */
  classNames?: KapiTurnstileClassNames | undefined;
  /** Ref to the root `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Cloudflare Turnstile (Managed mode). Loads Cloudflare's script once per page, draws the widget
 * and hands you the token with `onToken`. It reserves the widget's height, so nothing jumps, and
 * shows a retry button when the script cannot load and a message when the token expires.
 *
 * The page needs a CSP that allows `script-src` and `frame-src` for `https://challenges.cloudflare.com`.
 * The token only proves something once your server validates it with Cloudflare.
 */
export function KapiTurnstile({
  siteKey,
  onToken,
  onExpire,
  onError,
  action,
  theme = "auto",
  language = "es",
  widgetSize = "flexible",
  appearance = "always",
  resetKey,
  handleRef,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiTurnstileProps) {
  const tx = useLabels("turnstile", DEFAULT_TURNSTILE_LABELS, labels);
  const kapiTheme = useKapiTheme().theme;
  const resolvedTheme = resolveTurnstileTheme(theme, kapiTheme);

  const hostRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<{ api: KapiTurnstileApi; id: string } | null>(null);
  const hasTokenRef = useRef(false);
  const [status, setStatus] = useState<KapiTurnstileStatus>("loading");
  /** Bumped by a retry, to run the render effect again. */
  const [attempt, setAttempt] = useState(0);

  // Latest callbacks, so a new function each render does not rebuild the widget.
  const callbacks = useRef({ onToken, onExpire, onError });
  callbacks.current = { onToken, onExpire, onError };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let cancelled = false;
    let rendered: { api: KapiTurnstileApi; id: string } | null = null;
    // A re-render (new theme, key…) throws the old token away: tell the app.
    if (hasTokenRef.current) {
      hasTokenRef.current = false;
      callbacks.current.onExpire?.();
    }
    setStatus("loading");
    loadTurnstile().then(
      (api) => {
        if (cancelled) return;
        const id = api.render(host, {
          ...buildRenderOptions({
            siteKey,
            action,
            theme: resolvedTheme,
            language,
            size: widgetSize,
            appearance
          }),
          callback: (token: string) => {
            hasTokenRef.current = true;
            setStatus("ready");
            callbacks.current.onToken?.(token);
          },
          "expired-callback": () => {
            hasTokenRef.current = false;
            setStatus("expired");
            callbacks.current.onExpire?.();
          },
          "error-callback": (code?: unknown) => {
            hasTokenRef.current = false;
            setStatus("widget-error");
            callbacks.current.onError?.(code === undefined ? undefined : String(code));
            // `true` tells Cloudflare the error is handled (no console noise).
            return true;
          },
          "unsupported-callback": () => {
            hasTokenRef.current = false;
            setStatus("widget-error");
            callbacks.current.onError?.("unsupported");
            return true;
          }
        });
        if (id === undefined) {
          setStatus("widget-error");
          callbacks.current.onError?.();
          return;
        }
        rendered = { api, id };
        widgetRef.current = rendered;
        setStatus("ready");
      },
      () => {
        if (cancelled) return;
        setStatus("load-error");
        callbacks.current.onError?.("script-load-failed");
      }
    );
    return () => {
      cancelled = true;
      if (rendered) {
        try {
          rendered.api.remove(rendered.id);
        } catch {
          // The widget may already be gone (the script reloaded): nothing left to remove.
        }
      }
      if (widgetRef.current === rendered) widgetRef.current = null;
    };
  }, [siteKey, action, resolvedTheme, language, widgetSize, appearance, attempt]);

  const reset = useCallback(() => {
    const widget = widgetRef.current;
    if (!widget) {
      // Never rendered (the script failed): start over.
      setAttempt((n) => n + 1);
      return;
    }
    hasTokenRef.current = false;
    setStatus("ready");
    try {
      widget.api.reset(widget.id);
    } catch {
      setAttempt((n) => n + 1);
    }
  }, []);

  useImperativeHandle(handleRef, () => ({ reset }), [reset]);

  const firstKey = useRef(true);
  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false;
      return;
    }
    reset();
  }, [resetKey, reset]);

  const error = isErrorStatus(status);
  const message = error ? tx.loadError : status === "expired" ? tx.expired : null;

  return (
    <div
      ref={ref}
      {...rest}
      {...slot(
        TURNSTILE_SLOTS,
        "root",
        classNames,
        [className, error && "kapi-turnstile--error"].filter(Boolean).join(" ")
      )}
    >
      <div
        ref={hostRef}
        role="group"
        aria-label={tx.region}
        {...slot(TURNSTILE_SLOTS, "widget", classNames)}
        style={{ minHeight: reservedHeight(widgetSize, appearance) || undefined }}
      />
      <div role="status" aria-live="polite" {...slot(TURNSTILE_SLOTS, "status", classNames)}>
        {message !== null && (
          <>
            <p {...slot(TURNSTILE_SLOTS, "message", classNames)}>{message}</p>
            {error && (
              <button
                type="button"
                onClick={reset}
                {...slot(TURNSTILE_SLOTS, "retry", classNames, "kapi-btn kapi-btn--outline kapi-btn--sm")}
              >
                {tx.retry}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
