// Script de tema "antes de pintar" para SSR (Next.js, Remix…). El servidor no tiene storage, así que
// dibuja la raíz `.kapi` con el tema por defecto; el tema guardado recién lo lee el cliente al
// hidratar. Para que no haya un destello claro en una app oscura, este script corre en el `<head>`
// (bloqueante, antes de que se pinte el `<body>`), lee las mismas claves que `useKapiThemeState`
// (`kapi:theme`, `kapi:motion`, con su namespace) y escribe `data-theme`/`data-motion` en cada raíz
// `.kapi[data-theme]` que el parser va insertando (un MutationObserver hasta `DOMContentLoaded`;
// sus registros se entregan como microtarea, antes del siguiente pintado). La raíz de `KapiShell`
// lleva `suppressHydrationWarning`, así que esa diferencia con el HTML del servidor no avisa.
// Además escribe el tema resuelto en el `<html>` (`data-theme`), y con eso `@kapiuara/tokens` pinta
// el fondo de la página antes de que monte la app: sin el destello blanco de una app sólo de
// cliente mientras carga su JS (o si ese JS falla). Leer el storage puede tirar (cookies
// bloqueadas, `SecurityError`): entonces manda el SO, como sin preferencia guardada.
// Es lógica pura (devuelve un string): la consume `<KapiThemeScript />`, el plugin `kapiThemeBoot`
// de `@kapiuara/ui/vite` o el `<head>` de la app.

import { DEFAULT_STORAGE_NAMESPACE } from "./storageLogic";

export type KapiThemeScriptOptions = {
  /** Namespace de las claves (el mismo `storageNamespace` de `KapiShell`). Default `kapi`. */
  namespace?: string | undefined;
  /**
   * Tema con el que arranca la app si la persona todavía no eligió uno (nada válido guardado en
   * `kapi:theme`): el mismo `defaultThemePreference` de `KapiShell`/`KapiRoot`. No se guarda.
   * @default "system"
   */
  defaultPreference?: "light" | "dark" | "system" | undefined;
};

/* JSON seguro dentro de un `<script>`: `<` escapado para que no se pueda cerrar la etiqueta, y los
   separadores de línea U+2028/U+2029, que JSON acepta y JS viejo no. */
const scriptLiteral = (value: string): string =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

/**
 * Código JS (ES5, sin dependencias) que aplica el tema y el movimiento guardados a las raíces `.kapi`
 * antes de pintar, y escribe el tema resuelto en el `<html>`. Va en el `<head>` (o usa
 * `<KapiThemeScript />`). Nunca tira: sin storage sigue al SO.
 */
export const kapiThemeScript = ({ namespace, defaultPreference }: KapiThemeScriptOptions = {}): string => {
  const ns = scriptLiteral(namespace || DEFAULT_STORAGE_NAMESPACE);
  // Sin elección guardada: el default de la app. `system` deja el script como siempre (sigue al SO).
  const fallback =
    defaultPreference === "light" || defaultPreference === "dark"
      ? 'if(p!=="light"&&p!=="dark"&&p!=="system")p=' + scriptLiteral(defaultPreference) + ";"
      : "";
  return (
    "(function(){try{" +
    "var d=document,n=" +
    ns +
    ',q=".kapi[data-theme]",' +
    // Lee la clave nueva; si no está, la vieja `v2_*` (sólo lectura: la migra el hook). Sin storage
    // (o si tira) no hay preferencia guardada.
    'g=function(k,l){try{var s=window.localStorage,v=s.getItem(n+":"+k);return v===null?s.getItem(l):v}catch(e){return null}},' +
    'p=g("theme","v2_theme"),m=g("motion","v2_motion");' +
    fallback +
    // Sin preferencia válida guardada manda el SO (o el default de la app), como en `readThemePreference`.
    "var " +
    't=p==="dark"||(p!=="light"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light",' +
    'a=function(e){e.setAttribute("data-theme",t);if(m==="reduced")e.setAttribute("data-motion","reduced")},' +
    "w=function(e){if(e.nodeType!==1)return;if(e.matches(q))a(e);var r=e.querySelectorAll(q);for(var i=0;i<r.length;i++)a(r[i])};" +
    // El `<html>` lleva el tema resuelto: con eso tokens.css pinta el fondo de la página.
    'd.documentElement.setAttribute("data-theme",t);' +
    "w(d.documentElement);" +
    'if(d.readyState!=="loading"||!window.MutationObserver)return;' +
    "var o=new MutationObserver(function(l){for(var i=0;i<l.length;i++)for(var j=0;j<l[i].addedNodes.length;j++)w(l[i].addedNodes[j])});" +
    "o.observe(d.documentElement,{childList:true,subtree:true});" +
    'd.addEventListener("DOMContentLoaded",function(){o.disconnect()})' +
    "}catch(e){}})();"
  );
};

/**
 * El script de arranque con el namespace por defecto (`kapi`), listo para pegar en un `<script>`
 * inline del `<head>` del `index.html`. Con otro namespace, `kapiThemeScript({ namespace })`.
 */
export const KAPI_THEME_BOOT_SCRIPT: string = kapiThemeScript();
