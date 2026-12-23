// Arma el documento aislado de KapiMailPreview. El HTML del correo se trata como hostil.
//
// Son tres barreras, y cada una cubre lo que las otras no:
// 1. `sandbox=""` en el iframe (lo pone el componente): sin scripts, sin el origen de la app, sin
//    formularios, ventanas nuevas ni navegación de la página.
// 2. Una política de contenido propia al principio del `<head>`: nada se pide a la red, salvo imágenes
//    si se permiten.
// 3. Esta limpieza: el sandbox deja que un enlace navegue su propio iframe y ninguna política lo impide,
//    así que se quitan los destinos.

export type MailScheme = "light" | "dark";

export type MailDocument = {
  srcDoc: string;
  /** El correo pide imágenes (o fondos) a la red. */
  hasRemoteImages: boolean;
  /** Oscuro sin reglas propias del correo: hay que invertir los colores para simularlo. */
  simulatedDark: boolean;
};

/**
 * Lo que se quita entero. `svg` y `math` porque traen enlaces propios y otras reglas de lectura del HTML;
 * `template`, porque su contenido no se recorre y puede volver como shadow DOM declarativo.
 */
const REMOVED =
  "script, base, link, meta, title, iframe, frame, frameset, object, embed, applet, portal, svg, math, template, noscript";

/** Atributos que abren, envían o avisan a algún lado, o que toman el foco. */
const REMOVED_ATTRIBUTES = ["action", "formaction", "target", "ping", "download", "autofocus"];

/** Un destino que no navega ni toca el historial: con el sandbox el script no corre. Conserva `:link`. */
const NO_DESTINATION = "javascript:void(0)";

const REMOTE = /^\s*(?:https?:)?\/\//i;
const REMOTE_IN_SRCSET = /(?:^|[\s,])(?:https?:)?\/\//i;
const REMOTE_IN_CSS = /url\(\s*["']?\s*(?:https?:)?\/\//i;
const OWN_DARK = /prefers-color-scheme\s*:\s*dark/i;

/** Las consultas de tema del correo pasan a valer siempre o nunca: manda la vista, no el sistema. */
const fixScheme = (css: string, scheme: MailScheme): string =>
  css.replace(/prefers-color-scheme\s*:\s*(dark|light)/gi, (_, asked: string) =>
    asked.toLowerCase() === scheme ? "min-width: 0px" : "max-width: 0px"
  );

const withoutProtocol = (url: string): string => url.replace(/^\s*\/\//, "https://");

export const buildMailDocument = (
  html: string,
  { scheme, remoteImages }: { scheme: MailScheme; remoteImages: boolean },
  parser: { parseFromString: (html: string, type: "text/html") => Document }
): MailDocument => {
  // Un documento de DOMParser es inerte: no corre scripts ni pide imágenes.
  const doc = parser.parseFromString(html, "text/html");
  doc.querySelectorAll(REMOVED).forEach((el) => el.remove());

  let hasRemoteImages = false;
  let ownDark = false;
  for (const el of doc.querySelectorAll("*")) {
    for (const { name } of Array.from(el.attributes)) {
      if (name.startsWith("on") || REMOVED_ATTRIBUTES.includes(name)) el.removeAttribute(name);
    }
    const href = el.getAttribute("href");
    if (href !== null) {
      el.setAttribute("href", NO_DESTINATION);
      if (!el.hasAttribute("title")) el.setAttribute("title", href.trim());
    }
    for (const name of ["src", "background", "poster"]) {
      const url = el.getAttribute(name);
      if (url === null || !REMOTE.test(url)) continue;
      hasRemoteImages = true;
      el.setAttribute(name, withoutProtocol(url));
    }
    if (REMOTE_IN_SRCSET.test(el.getAttribute("srcset") ?? "")) hasRemoteImages = true;
    if (REMOTE_IN_CSS.test(el.getAttribute("style") ?? "")) hasRemoteImages = true;

    const media = el.getAttribute("media");
    if (media !== null) {
      ownDark ||= OWN_DARK.test(media);
      el.setAttribute("media", fixScheme(media, scheme));
    }
    if (el.localName === "style") {
      const css = el.textContent ?? "";
      ownDark ||= OWN_DARK.test(css);
      if (REMOTE_IN_CSS.test(css)) hasRemoteImages = true;
      el.textContent = fixScheme(css, scheme);
    }
  }

  const simulatedDark = scheme === "dark" && !ownDark;
  const images = remoteImages ? "data: https: http:" : "data:";
  const first = (tag: string, attributes: Record<string, string>, text = "") => {
    const el = doc.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    el.textContent = text;
    return el;
  };
  doc.head.prepend(
    first("meta", {
      "http-equiv": "Content-Security-Policy",
      content: `default-src 'none'; img-src ${images}; style-src 'unsafe-inline'; font-src data:; form-action 'none'`
    }),
    first("meta", { charset: "utf-8" }),
    first("meta", { name: "referrer", content: "no-referrer" }),
    // La base de un `srcdoc` es la página de la app: sin esto, una dirección relativa apunta a ella.
    first("base", { href: "about:srcdoc" }),
    // `:where()`: cualquier estilo del correo gana. El esquema va forzado para no seguir al sistema.
    first(
      "style",
      {},
      `:root{color-scheme:${scheme === "dark" && ownDark ? "dark" : "light"}!important}` +
        // Sin fondo acá: taparía el del `body`, que se extiende a toda la página. El de base lo pone el iframe.
        ":where(html){color:CanvasText;font-family:sans-serif}" +
        // La simulación invierte el iframe entero; las imágenes se invierten otra vez y quedan como son.
        // Una bloqueada muestra su texto alternativo, que se invierte como el resto.
        (simulatedDark
          ? `${remoteImages ? "img,video" : 'img[src^="data:" i]'}{filter:invert(1) hue-rotate(180deg)!important}`
          : "")
    )
  );
  return { srcDoc: `<!DOCTYPE html>${doc.documentElement.outerHTML}`, hasRemoteImages, simulatedDark };
};
