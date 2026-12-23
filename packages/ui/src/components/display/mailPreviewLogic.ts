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

// Ninguna expresión de acá puede volver atrás sobre un tramo largo: un correo con miles de espacios
// dejaba la pestaña colgada. Los espacios opcionales van una sola vez, y lo que no se cierra llega al final.
const REMOTE = /^(?:https?:|[\\/]{2})/i;
const REMOTE_IN_SRCSET = /(?:^|[\s,])(?:https?:|[\\/]{2})/i;
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/g;
const CSS_ESCAPE = /\\(?:([0-9a-f]{1,6})\s?|([^]))/gi;
/** Lo que nombra una dirección sin ser una imagen, y esta vista no carga nunca. */
const CSS_NOT_IMAGES = /@(?:import|namespace)[^;]*|@font-face[^}]*/gi;
const REMOTE_IN_CSS = /https?:|["'(]\s*[\\/]{2}/i;

/** Si el CSS pide una imagen a la red. Ante la duda dice que sí: sobra un interruptor, no se esconde un pedido. */
const cssAsksRemote = (css: string): boolean =>
  REMOTE_IN_CSS.test(
    css
      .replace(CSS_COMMENT, "")
      .replace(CSS_ESCAPE, (_, code: string | undefined, plain: string | undefined) => {
        if (code === undefined) return plain ?? "";
        const point = parseInt(code, 16);
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
      })
      .replace(CSS_NOT_IMAGES, "")
  );
const OWN_DARK = /prefers-color-scheme\s*:\s*dark/i;

/** Las consultas de tema del correo pasan a valer siempre o nunca: manda la vista, no el sistema. */
const fixScheme = (css: string, scheme: MailScheme): string =>
  css.replace(/prefers-color-scheme\s*:\s*(dark|light)/gi, (_, asked: string) =>
    asked.toLowerCase() === scheme ? "min-width: 0px" : "max-width: 0px"
  );

// Una dirección sin protocolo toma el de la página, que en un `srcdoc` no es ninguno.
const cssWithProtocol = (css: string): string =>
  css.replace(/(url\(\s*(?:["']\s*)?)\/\//gi, (_, open: string) => `${open}https://`);
const srcsetWithProtocol = (srcset: string): string =>
  srcset.replace(/(^|[\s,])\/\//g, (_, before: string) => `${before}https://`);

export const buildMailDocument = (
  html: string,
  { scheme, remoteImages }: { scheme: MailScheme; remoteImages: boolean },
  parser: { parseFromString: (html: string, type: "text/html") => Document }
): MailDocument => {
  // Un documento de DOMParser es inerte: no corre scripts ni pide imágenes.
  const doc = parser.parseFromString(html, "text/html");
  // Un campo llamado `getAttribute` tapa ese método en su formulario, y una imagen llamada `head` tapa el
  // del documento. Los métodos salen de un documento vacío, que el correo no puede tocar.
  const own = parser.parseFromString("", "text/html");
  const plain = own.createElement("p");
  const search: (this: Document, selector: string) => NodeListOf<Element> = Reflect.get(
    own,
    "querySelectorAll"
  );
  const all = (selector: string) => search.call(doc, selector);
  const names = (el: Element) => plain.getAttributeNames.call(el);
  const read = (el: Element, name: string) => plain.getAttribute.call(el, name);
  const write = (el: Element, name: string, value: string) => plain.setAttribute.call(el, name, value);

  for (const el of all(REMOVED)) plain.remove.call(el);

  let hasRemoteImages = false;
  let ownDark = false;
  for (const el of all("*")) {
    for (const name of names(el))
      if (name.startsWith("on") || REMOVED_ATTRIBUTES.includes(name)) plain.removeAttribute.call(el, name);
    const href = read(el, "href");
    if (href !== null) {
      write(el, "href", NO_DESTINATION);
      if (read(el, "title") === null) write(el, "title", href.trim());
    }
    for (const name of ["src", "background", "poster"]) {
      // Como la lee el navegador: sin espacios alrededor ni saltos adentro.
      const url = read(el, name)
        ?.trim()
        .replace(/[\t\n\r]/g, "");
      if (url === undefined || !REMOTE.test(url)) continue;
      hasRemoteImages = true;
      write(el, name, url.replace(/^[\\/]{2}/, "https://"));
    }
    const srcset = read(el, "srcset");
    if (srcset !== null && REMOTE_IN_SRCSET.test(srcset)) {
      hasRemoteImages = true;
      write(el, "srcset", srcsetWithProtocol(srcset));
    }
    const style = read(el, "style");
    if (style !== null && cssAsksRemote(style)) {
      hasRemoteImages = true;
      write(el, "style", cssWithProtocol(style));
    }

    const media = read(el, "media");
    if (media !== null) {
      ownDark ||= OWN_DARK.test(media);
      write(el, "media", fixScheme(media, scheme));
    }
    if (el.localName === "style") {
      const css = el.textContent ?? "";
      ownDark ||= OWN_DARK.test(css);
      if (cssAsksRemote(css)) hasRemoteImages = true;
      el.textContent = cssWithProtocol(fixScheme(css, scheme));
    }
  }

  const simulatedDark = scheme === "dark" && !ownDark;
  const images = remoteImages ? "data: https: http:" : "data:";
  const first = (tag: string, attributes: Record<string, string>, text = "") => {
    const el = own.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    el.textContent = text;
    return el;
  };
  all("head")[0]!.prepend(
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
  return { srcDoc: `<!DOCTYPE html>${all("html")[0]!.outerHTML}`, hasRemoteImages, simulatedDark };
};
