// El `id` del DOM de una pregunta. No es la clave de su respuesta (`formItemKey`): esa lleva el id
// del elemento tal como vino, y un `id` del DOM no admite cualquier cosa.

const SAFE = /^[A-Za-z0-9]$/;

/**
 * Un texto cualquiera como parte de un `id`: las letras sin acento y los números quedan, y cada
 * otro carácter va como `_` + su punto de código en hexadecimal + `_` (`C 1` es `C_20_1`).
 *
 * Dos textos distintos dan dos partes distintas, también cuando sólo difieren en lo que se
 * reemplaza (`C 1`, `C_1` y `C-1`): el `_` se codifica como cualquier otro. El resultado no lleva
 * espacios (un `aria-labelledby` con un espacio son dos ids) ni nada que haya que escapar en un
 * selector o en el `#` de un enlace.
 */
export const fieldIdPart = (text: string): string =>
  Array.from(text, (char) => (SAFE.test(char) ? char : `_${(char.codePointAt(0) ?? 0).toString(16)}_`)).join(
    ""
  );

/** Un id de pregunta válido (`validateQuestionnaire`) ya sirve como está. */
const QUESTION_ID = /^[A-Za-z0-9_]+$/;

/**
 * El `id` del control de una pregunta: el prefijo del recorrido y el id de la pregunta, y en una
 * sección repetida, el del elemento codificado (`fieldIdPart`). Fuera de una sección repetida es el
 * mismo de siempre.
 */
export const formFieldId = (baseId: string, questionId: string, elementId: string | null): string => {
  const question = QUESTION_ID.test(questionId) ? questionId : fieldIdPart(questionId);
  return elementId === null ? `${baseId}-${question}` : `${baseId}-${question}-${fieldIdPart(elementId)}`;
};
