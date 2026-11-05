import { useRef } from "react";

/**
 * Igualdad superficial: mismo valor, o dos arrays con los mismos elementos (por identidad) en el
 * mismo orden, o dos objetos planos con las mismas claves propias y valores idénticos.
 */
export const shallowEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, i) => Object.is(item, b[i]));
  }
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  const rb = b as Record<string, unknown>;
  const ra = a as Record<string, unknown>;
  return ka.every((k) => Object.hasOwn(rb, k) && Object.is(ra[k], rb[k]));
};

/**
 * Devuelve el valor del render anterior mientras sea superficialmente igual al nuevo: un array u
 * objeto escrito inline por el consumidor (`columns={[a, b]}`, `labels={{ … }}`) conserva su
 * identidad y no invalida memos ni filas memoizadas. Un elemento nuevo (otra columna con otro
 * `render`) sí cambia la identidad. Interno, no se exporta.
 */
export const useShallowStable = <T>(value: T): T => {
  const ref = useRef(value);
  if (!shallowEqual(ref.current, value)) ref.current = value;
  return ref.current;
};
