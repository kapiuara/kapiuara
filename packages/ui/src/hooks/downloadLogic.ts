// Archivos: nombre desde Content-Disposition, tipo para mostrarlo y descarga de un Blob.
// Puro salvo `downloadBlob`, que toca el DOM lo mínimo (un <a> temporal).

/** Cómo se puede mostrar un archivo en el navegador. */
export type KapiuaraFileKind = "pdf" | "image" | "text" | "other";

/** Se queda con el último segmento de una ruta (un nombre de archivo nunca trae directorios). */
const baseName = (name: string): string => name.split(/[\\/]/).pop() ?? "";

/** Parte los parámetros de un header respetando comillas (`a=1; b="x;y"`). */
const headerParams = (header: string): Map<string, string> => {
  const params = new Map<string, string>();
  const re = /;\s*([^\s=;]+)\s*=\s*("(?:[^"\\]|\\.)*"|[^;]*)/g;
  for (const match of `;${header}`.matchAll(re)) {
    const key = (match[1] ?? "").toLowerCase();
    let value = (match[2] ?? "").trim();
    if (value.startsWith('"')) value = value.slice(1, -1).replace(/\\(["\\])/g, "$1");
    if (!params.has(key)) params.set(key, value);
  }
  return params;
};

/** Decodifica un valor extendido RFC 5987 (`UTF-8'es'a%C3%B1o.csv`). `null` si es inválido. */
const decodeExtValue = (value: string): string | null => {
  const match = /^([^']*)'[^']*'(.*)$/.exec(value);
  if (!match) return null;
  const charset = (match[1] ?? "").toLowerCase();
  if (charset !== "utf-8" && charset !== "") return null;
  try {
    return decodeURIComponent(match[2] ?? "");
  } catch {
    return null;
  }
};

/**
 * Nombre de archivo de un header `Content-Disposition` (RFC 6266): `filename*` (UTF-8, codificado)
 * gana sobre `filename`. Se descartan las rutas. `null` si no trae nombre.
 */
export const fileNameFromContentDisposition = (header: string | null | undefined): string | null => {
  if (!header) return null;
  const params = headerParams(header);
  const ext = params.get("filename*");
  const decoded = ext === undefined ? null : decodeExtValue(ext);
  const name = baseName(decoded ?? params.get("filename") ?? "");
  return name || null;
};

/** Nombre de archivo del último segmento de una URL (sin query ni hash). `null` para `blob:`/`data:`. */
export const fileNameFromUrl = (url: string): string | null => {
  if (!url || /^(blob|data):/i.test(url)) return null;
  // Sin el origen: `https://host` solo no tiene nombre de archivo (no es "host").
  const path = (url.split(/[?#]/)[0] ?? "").replace(/^[a-z][a-z0-9+.-]*:\/\/[^/\\]*/i, "");
  const last = baseName(path);
  if (!last) return null;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
};

const IMAGE_EXT = new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg", "ico"]);
const TEXT_EXT = new Set(["txt", "log", "json", "md"]);
const TEXT_MIME = new Set(["text/plain", "application/json"]);
/** `tipo/subtipo` con un tipo registrado. Se prueba después de la extensión: `text/nota.txt` es una ruta. */
const MIME_RE = /^(application|audio|font|image|message|model|multipart|text|video)\/[a-z0-9.+-]+$/;

/**
 * Tipo de visualización a partir de un MIME (`application/pdf`) o de un nombre/URL (`acta.pdf`).
 * `text` es solo texto plano y JSON: CSV, HTML y el resto van a `other` (se descargan).
 */
export const fileKind = (mimeOrName: string | null | undefined): KapiuaraFileKind => {
  const value = (mimeOrName ?? "").trim().toLowerCase();
  if (!value) return "other";
  // Primero la extensión conocida del último segmento; un MIME no trae ninguna (`vnd.ms-excel` no lo es).
  const name = baseName(value.split(/[?#]/)[0] ?? "");
  const dot = name.lastIndexOf(".");
  const ext = dot < 0 ? "" : name.slice(dot + 1);
  if (ext === "pdf") return "pdf";
  if (IMAGE_EXT.has(ext)) return "image";
  if (TEXT_EXT.has(ext)) return "text";
  const mime = (value.split(";")[0] ?? "").trim();
  if (!MIME_RE.test(mime)) return "other";
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "image";
  if (TEXT_MIME.has(mime)) return "text";
  return "other";
};

const SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const sizeFormatters = new Map<string, Intl.NumberFormat>();
const sizeFormatterFor = (locale: string, digits: number) => {
  const key = `${locale}|${digits}`;
  let f = sizeFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { maximumFractionDigits: digits });
    sizeFormatters.set(key, f);
  }
  return f;
};

/**
 * Tamaño legible en base 1024: "0 B", "512 B", "1,5 KB", "23 MB", "1,2 GB" (bytes sin decimales; el
 * resto con un decimal como máximo, según `locale`). Si el redondeo llega a 1024 sube de unidad
 * ("1 MB", nunca "1024 KB"). Negativo, `NaN` o infinito → "".
 */
export const formatFileSize = (bytes: number, locale = "es"): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  let unit = 0;
  let value = bytes;
  while (unit < SIZE_UNITS.length - 1 && value >= 1024) {
    value /= 1024;
    unit++;
  }
  const digits = unit === 0 ? 0 : 1;
  const factor = 10 ** digits;
  if (Math.round(value * factor) / factor >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${sizeFormatterFor(locale, unit === 0 ? 0 : 1).format(value)} ${SIZE_UNITS[unit]}`;
};

/** Quita controles C0 y espacios (U+0000–U+0020) de los bordes, como el parser de URL. */
const stripC0Edges = (value: string): string => {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) start++;
  while (end > start && value.charCodeAt(end - 1) <= 0x20) end--;
  return value.slice(start, end);
};

/**
 * URL que se puede poner en un `href`/`data`/`src` del visor: relativa, `http(s):`, `blob:` o un
 * `data:` de imagen o PDF. Rechaza `javascript:` y el resto de los esquemas.
 */
export const isSafeFileUrl = (url: string): boolean => {
  // Igual que el parser de URL del navegador: quita tab/salto de línea en cualquier lugar y controles C0 y
  // espacios en los bordes (si no, `java\tscript:` parecería relativa y el navegador la correría igual).
  const value = stripC0Edges(url.replace(/[\t\n\r]/g, "")).toLowerCase();
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(value)?.[1];
  if (scheme === undefined) return true;
  if (scheme === "data") return /^data:(image\/|application\/pdf[;,])/.test(value);
  return scheme === "http" || scheme === "https" || scheme === "blob";
};

/**
 * Descarga un Blob con un nombre: crea una URL temporal, hace click en un `<a download>` y lo quita.
 * La URL se revoca en el próximo tick (para que el click llegue a iniciar la descarga). Fuera del
 * navegador no hace nada.
 */
export const downloadBlob = (blob: Blob, fileName: string): void => {
  if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
