// `@kapiuara/ui/vite`: el plugin de Vite que mete el script de arranque del tema en el `index.html`.
//
// Una app sólo de cliente se ve BLANCA mientras carga su JS (y si falla): los tokens sólo pintan bajo
// la raíz `.kapi` que monta React. El plugin hace dos cosas en el HTML, las dos antes del primer
// pintado y sin depender del bundle de la app:
//   - pega inline al principio del `<head>` el script de `kapiThemeScript`, que lee el tema guardado
//     (o el del SO) y lo escribe en `data-theme` del `<html>`; con eso `@kapiuara/tokens` pinta el
//     fondo de la página con el de la raíz;
//   - escribe `data-theme="system"` en el `<html>` del archivo, así aunque el script no llegue a
//     correr la página sigue al SO por CSS. Un `data-theme` que la página ya trae no se toca.
//
// Sin dependencias: el tipo del plugin es estructural (lo que Vite lee de él), así no hace falta
// importar `vite` ni en tipos ni en runtime.

import { kapiThemeScript } from "./hooks/themeScript";

export type KapiThemeBootOptions = {
  /** Namespace de las preferencias (el mismo `storageNamespace` de `KapiShell`). Default `kapi`. */
  namespace?: string | undefined;
  /**
   * Tema con el que arranca la app si la persona todavía no eligió uno: el mismo
   * `defaultThemePreference` de `KapiShell`/`KapiRoot`. Lo aplica el script y marca el `<html>`
   * (`data-theme="light"`), así no hay destello. No se guarda. @default "system"
   */
  defaultPreference?: "light" | "dark" | "system" | undefined;
};

/** Una etiqueta que Vite inyecta en el HTML (subconjunto de `HtmlTagDescriptor`). */
export type KapiThemeBootTag = {
  tag: "script";
  children: string;
  injectTo: "head-prepend";
};

/** Lo que Vite necesita de este plugin (subconjunto estructural de `Plugin`). */
export type KapiThemeBootPlugin = {
  name: "kapi-theme-boot";
  transformIndexHtml: (html: string) => { html: string; tags: KapiThemeBootTag[] };
};

/** El primer `<html …>` del documento, con sus atributos. */
const HTML_OPEN = /<html(\s[^>]*)?>/i;

/** Agrega `data-theme` (el default de la app, `system` si no hay) al `<html>` salvo que ya traiga uno. */
const markHtml = (html: string, theme: string): string =>
  html.replace(HTML_OPEN, (tag: string, attrs: string | undefined = "") =>
    /\sdata-theme\s*=/i.test(attrs) ? tag : `<html${attrs} data-theme="${theme}">`
  );

/**
 * Plugin de Vite: el tema (claro u oscuro, el guardado o el del SO) pinta la página desde el primer
 * cuadro, antes de que monte la app.
 *
 *   // vite.config.ts (se importa de `@kapiuara/ui/vite`)
 *   export default defineConfig({ plugins: [react(), kapiThemeBoot()] });
 */
export const kapiThemeBoot = ({
  namespace,
  defaultPreference
}: KapiThemeBootOptions = {}): KapiThemeBootPlugin => {
  const children = kapiThemeScript({ namespace, defaultPreference });
  const mark = defaultPreference === "light" || defaultPreference === "dark" ? defaultPreference : "system";
  return {
    name: "kapi-theme-boot",
    transformIndexHtml: (html) => ({
      html: markHtml(html, mark),
      tags: [{ tag: "script", children, injectTo: "head-prepend" }]
    })
  };
};
