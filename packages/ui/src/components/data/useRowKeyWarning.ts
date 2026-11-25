import { useEffect, useRef } from "react";

/** Qué falla en las claves de fila: alguna sin valor en `keyField`, o dos filas con el mismo. */
export type RowKeyProblem = "missing" | "duplicate";

/**
 * Primer problema de las claves de `rows`, o `null` si cada fila tiene una propia.
 *
 * Recibe cómo se saca la clave, no de qué campo: así mide las claves que la tabla usa DE VERDAD,
 * vengan de `keyField` o de un `getRowKey` del consumidor. La salida de escape de tipos no afloja
 * este aviso.
 */
export const rowKeyProblem = <T>(rows: readonly T[], clave: (row: T) => unknown): RowKeyProblem | null => {
  const seen = new Set<unknown>();
  for (const row of rows) {
    const key = clave(row);
    if (key === undefined || key === null) return "missing";
    if (seen.has(key)) return "duplicate";
    seen.add(key);
  }
  return null;
};

const MESSAGES: Record<RowKeyProblem, string> = {
  missing: "hay filas sin valor en",
  duplicate: "hay filas con el mismo valor en"
};

/**
 * Aviso de desarrollo (una vez por problema y por instancia): filas sin clave propia. Con claves
 * repetidas o vacías, la selección, la expansión y las keys de React se mezclan entre filas (un clic
 * selecciona todas) y nada más lo señala. En producción no hace nada.
 */
export const useRowKeyWarning = <T>(
  name: string,
  rows: readonly T[],
  clave: (row: T) => unknown,
  origen: string
) => {
  const warned = useRef<RowKeyProblem | null>(null);
  const ultima = useRef(clave);
  ultima.current = clave;
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const problem = rowKeyProblem(rows, ultima.current);
    if (!problem || warned.current === problem) return;
    warned.current = problem;
    console.warn(
      `${name}: ${MESSAGES[problem]} ${origen}. La selección, la expansión y las ` +
        "keys de React se mezclan entre filas. Pasa keyField con el campo que identifica a cada fila, " +
        "o getRowKey si la clave hay que calcularla."
    );
    // `clave` se recrea en cada render del consumidor; lo que tiene que disparar el chequeo es que
    // cambien las filas o el origen de la clave, no la identidad de la función. (Ya no hace falta
    // silenciar `exhaustive-deps`: la regla dejó de reclamar y el `eslint-disable` quedó colgado,
    // que el linter reporta como aviso y pone `pnpm check` en rojo.)
  }, [name, rows, origen]);
};
