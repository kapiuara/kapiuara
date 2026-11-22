/**
 * `true` si la lista de dependencias cambió respecto de la anterior, con la misma regla que React:
 * largo distinto, o algún elemento distinto por `Object.is`.
 *
 * Por qué así y no serializando con `JSON.stringify`, que es lo primero que uno escribe: un
 * `Date`, un `Map` o una función no sobreviven, dos objetos distintos con los mismos campos dan la
 * misma cadena —y entonces un cambio real no re-dispara la carga—, y una referencia circular tira
 * una excepción adentro de un hook. Comparar por identidad es exactamente lo que el consumidor
 * espera, porque es lo que ya hace con `useEffect`.
 */
export const depsChanged = (anterior: readonly unknown[] | null, actual: readonly unknown[]): boolean => {
  if (anterior === null) return true;
  if (anterior.length !== actual.length) return true;
  return actual.some((valor, i) => !Object.is(valor, anterior[i]));
};
