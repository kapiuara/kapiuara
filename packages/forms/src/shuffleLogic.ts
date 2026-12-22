// Mezclar opciones o preguntas sin azar de verdad: el orden sale de una semilla, así la misma
// persona ve lo mismo cada vez que vuelve y un test puede fijar el resultado.
import { KAPI_FORM_OTHER_ID } from "./model";

/** Lo mínimo que tiene que traer algo para poder mezclarse. */
export type KapiFormShuffleItem = {
  /** El id. El de «Otro» (`other`) nunca se mueve. */
  id: string;
  /** Con `true`, conserva su lugar. */
  fixed?: boolean | undefined;
};

/** FNV-1a de 32 bits sobre las unidades UTF-16 del texto. */
const hashSeed = (seed: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

/** mulberry32: un generador chico y de buena distribución. Devuelve números en [0, 1). */
const mulberry32 = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Devuelve los ítems en otro orden, siempre el mismo para la misma semilla. «Otro» y los ítems con
 * `fixed: true` conservan su lugar; los demás se reparten entre los lugares que quedan. No modifica
 * la lista que recibe.
 *
 * La semilla la arma la app con algo estable de la persona y del lugar, por ejemplo
 * `` `${respondentId}:${question.id}` ``: con la misma para todas las preguntas, todas saldrían
 * mezcladas igual. La mezcla es sólo de presentación: `evaluateQuestionnaire` no la conoce.
 */
export const shuffleItems = <T extends KapiFormShuffleItem>(items: readonly T[], seed: string): T[] => {
  const result = [...items];
  const slots: number[] = [];
  result.forEach((item, index) => {
    if (item.fixed !== true && item.id !== KAPI_FORM_OTHER_ID) slots.push(index);
  });
  const movable = slots.map((index) => result[index] as T);
  const random = mulberry32(hashSeed(seed));
  // Fisher–Yates, del final al principio.
  for (let i = movable.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = movable[i] as T;
    movable[i] = movable[j] as T;
    movable[j] = held;
  }
  slots.forEach((slot, i) => {
    result[slot] = movable[i] as T;
  });
  return result;
};
