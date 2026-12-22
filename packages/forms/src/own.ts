// Interno: no sale por ningún barril. Leer y escribir claves que vienen de afuera sin tropezar con
// lo que un objeto hereda.

/** Un id puede ser cualquier palabra, `constructor` incluida: sólo cuenta lo que el objeto trae como propio. */
export const readOwn = <T>(record: Record<string, T> | undefined | null, key: string): T | undefined =>
  record !== undefined && record !== null && Object.prototype.hasOwnProperty.call(record, key)
    ? record[key]
    : undefined;

/** Escribe una clave como propiedad propia, también si se llama `__proto__`. */
export const writeOwn = <T>(record: Record<string, T>, key: string, value: T): void => {
  Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
};
