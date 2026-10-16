/** Lógica pura del avatar (sin React): iniciales y color determinístico. */

/** Hasta 2 letras mayúsculas con la inicial de las dos primeras palabras. "" si no hay nombre. */
export const initialsFrom = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toLocaleUpperCase();

/** Hash determinístico (djb2) de `key` mapeado a 0..n-1. `n <= 0` devuelve 0. */
export const colorIndexFrom = (key: string, n: number): number => {
  if (n <= 0) return 0;
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) >>> 0;
  return h % n;
};
