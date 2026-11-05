// Dirección del texto (LTR/RTL) leída del DOM: la fuente de verdad es el atributo `dir` más cercano
// (en la raíz `.kapi` o en cualquier ancestro), el mismo que usa el navegador para las propiedades
// lógicas del CSS. Leerlo en el momento del evento evita un contexto más y funciona en portales,
// que se montan dentro de la raíz y heredan su `dir`.

/** Dirección del texto. */
export type KapiDir = "ltr" | "rtl";

/**
 * Única fuente de la dirección del texto: el `dir` del ancestro más cercano que lo declara (incluido
 * `el`), el mismo que usa el CSS para sus propiedades lógicas. Sin ningún `dir` en el DOM vale
 * `fallback` (el `dir` del `KapiLocaleProvider`, que KapiShell escribe en la raíz) o LTR. Un `dir`
 * declarado le gana al del provider: así el teclado, el posicionamiento y el CSS nunca discrepan.
 * `"rtl"` solo si el atributo dice `rtl`; cualquier otro valor declarado es `"ltr"`.
 */
export const resolveDirection = (el: Element | null | undefined, fallback?: KapiDir | undefined): KapiDir => {
  const declared = typeof el?.closest === "function" ? el.closest("[dir]") : null;
  if (!declared) return fallback ?? "ltr";
  return declared.getAttribute("dir")?.toLowerCase() === "rtl" ? "rtl" : "ltr";
};

/**
 * Dirección efectiva de `el` según el DOM (`resolveDirection` sin provider): el `dir` del ancestro más
 * cercano que lo declara; ninguno es `"ltr"`.
 */
export const directionOf = (el: Element | null | undefined): KapiDir => resolveDirection(el);

/**
 * Flechas horizontales en términos lógicos: en RTL, ArrowLeft avanza (va hacia el fin) y ArrowRight
 * retrocede, así que se intercambian antes de pasarlas a la lógica pura, que razona en LTR. Las
 * demás teclas pasan tal cual.
 */
export const logicalArrowKey = (key: string, dir: KapiDir): string => {
  if (dir !== "rtl") return key;
  if (key === "ArrowLeft") return "ArrowRight";
  if (key === "ArrowRight") return "ArrowLeft";
  return key;
};

/** `logicalArrowKey` con la dirección del elemento del evento (el que tiene el handler). */
export const logicalKeyOf = (event: { key: string; currentTarget: EventTarget | null }): string => {
  return logicalArrowKey(event.key, directionOf(event.currentTarget as Element | null));
};

/**
 * Lado físico de un panel declarado `"left"`/`"right"` cuando el layout usa propiedades lógicas: en
 * RTL el panel "left" (inicio) se dibuja a la derecha, así que su arrastre y sus flechas son los de
 * un panel derecho. En LTR devuelve el mismo lado.
 */
export const physicalSide = (side: "left" | "right", dir: KapiDir): "left" | "right" =>
  dir === "rtl" ? (side === "left" ? "right" : "left") : side;
