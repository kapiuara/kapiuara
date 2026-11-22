/**
 * La lógica de un código en cajas, separada del DOM.
 *
 * Trabaja sobre las CAJAS (`readonly string[]`) y no sobre un string, y no es un detalle: una caja
 * del medio puede quedar vacía, y un string no tiene huecos. El componente une las cajas para
 * avisar el valor; acá las posiciones se respetan.
 */

/** Qué acepta cada caja. */
export type KapiPinInputType = "numeric" | "alphanumeric";

/** El resultado de una edición: las cajas nuevas y en cuál queda el foco. */
export type KapiPinEdit = { boxes: readonly string[]; focus: number };

const ACEPTA: Record<KapiPinInputType, RegExp> = {
  numeric: /[^0-9]/g,
  alphanumeric: /[^0-9a-zA-Z]/g
};

/** Deja sólo lo que el tipo acepta; el alfanumérico va en mayúscula, que es como se leen los códigos. */
export const sanitizePin = (raw: string, type: KapiPinInputType): string => {
  const limpio = raw.replace(ACEPTA[type], "");
  return type === "alphanumeric" ? limpio.toUpperCase() : limpio;
};

/** Las cajas de un valor: `length` posiciones, las que faltan vacías. */
export const splitPin = (value: string, length: number): readonly string[] =>
  Array.from({ length }, (_, i) => value[i] ?? "");

/** El valor que ve el consumidor: las cajas unidas, sin los huecos. */
export const joinPin = (boxes: readonly string[]): string => boxes.join("");

/** Reparte `texto` desde `index` y devuelve dónde queda el foco. */
const repartir = (
  boxes: readonly string[],
  index: number,
  texto: string,
  type: KapiPinInputType
): KapiPinEdit => {
  const limpio = sanitizePin(texto, type);
  if (!limpio) return { boxes, focus: index };
  const next = [...boxes];
  let i = index;
  for (const ch of limpio) {
    if (i >= next.length) break;
    next[i] = ch;
    i += 1;
  }
  // El foco va a la caja siguiente a la última escrita, sin pasarse de la última.
  return { boxes: next, focus: Math.min(i, next.length - 1) };
};

/**
 * Escribir en una caja. Sobrescribe esa posición y pasa a la siguiente.
 *
 * Acepta varios caracteres a propósito: un autocompletado de SMS o del gestor de contraseñas
 * entrega el código entero en un solo evento, y si sólo se tomara el primero quedaría un dígito.
 */
export const pinAfterInput = (
  boxes: readonly string[],
  index: number,
  entrada: string,
  type: KapiPinInputType
): KapiPinEdit => repartir(boxes, index, entrada, type);

/** Pegar. Funciona desde CUALQUIER caja, no sólo desde la primera: llena desde donde está el cursor. */
export const pinAfterPaste = (
  boxes: readonly string[],
  index: number,
  texto: string,
  type: KapiPinInputType
): KapiPinEdit => repartir(boxes, index, texto, type);

/**
 * Backspace. Sobre una caja con contenido la vacía y se queda; sobre una vacía borra LA ANTERIOR y
 * se mueve ahí. Sin esa segunda regla hay que apretar dos veces por dígito para corregir.
 */
export const pinAfterBackspace = (boxes: readonly string[], index: number): KapiPinEdit => {
  const next = [...boxes];
  if (next[index]) {
    next[index] = "";
    return { boxes: next, focus: index };
  }
  if (index === 0) return { boxes, focus: 0 };
  next[index - 1] = "";
  return { boxes: next, focus: index - 1 };
};
