import type { Ref } from "react";
import { kapiThemeScript } from "../../hooks/themeScript";

export type KapiThemeScriptProps = {
  /** Namespace de las preferencias (el mismo `storageNamespace` de `KapiShell`). Default `kapi`. */
  namespace?: string | undefined;
  /**
   * Tema con el que arranca la app si la persona no eligió uno: el mismo `defaultThemePreference` de
   * `KapiShell`/`KapiRoot`. @default "system"
   */
  defaultPreference?: "light" | "dark" | "system" | undefined;
  /** Nonce de la Content-Security-Policy (`script-src 'nonce-…'`) para permitir el script inline. */
  nonce?: string | undefined;
  /** `id` del `<script>`. */
  id?: string | undefined;
  /** Ref al `<script>`. */
  ref?: Ref<HTMLScriptElement> | undefined;
};

/**
 * Aplica el tema y el movimiento guardados a la raíz `.kapi` ANTES de pintar, en apps con SSR
 * (Next.js, Remix). Va en el `<head>` del documento que arma el servidor:
 *
 *   // app/layout.tsx (Next.js App Router)
 *   <html lang="es"><head><KapiThemeScript nonce={nonce} /></head><body>…</body></html>
 *
 * Sin él, el HTML del servidor sale con el tema claro y el guardado recién aparece al hidratar (un
 * destello). En una app sólo de cliente no hace falta: React no ejecuta scripts que renderiza él.
 * El código es `kapiThemeScript()`, por si el `<head>` lo arma otra cosa que React.
 */
export const KapiThemeScript = ({ namespace, defaultPreference, nonce, id, ref }: KapiThemeScriptProps) => (
  <script
    ref={ref}
    {...(id === undefined ? {} : { id })}
    {...(nonce === undefined ? {} : { nonce })}
    // El navegador oculta el `nonce` del DOM después de usarlo: el atributo difiere al hidratar.
    suppressHydrationWarning
    dangerouslySetInnerHTML={{ __html: kapiThemeScript({ namespace, defaultPreference }) }}
  />
);
