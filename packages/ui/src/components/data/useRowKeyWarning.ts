import { useEffect, useRef } from "react";

/** Qué falla en las claves de fila: alguna sin valor en `keyField`, o dos filas con el mismo. */
export type RowKeyProblem = "missing" | "duplicate";

/** Primer problema de las claves de `rows` según `keyField`, o `null` si cada fila tiene una propia. */
export const rowKeyProblem = <T>(rows: readonly T[], keyField: keyof T): RowKeyProblem | null => {
  const seen = new Set<unknown>();
  for (const row of rows) {
    const key = row[keyField];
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
export const useRowKeyWarning = <T>(name: string, rows: readonly T[], keyField: keyof T) => {
  const warned = useRef<RowKeyProblem | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const problem = rowKeyProblem(rows, keyField);
    if (!problem || warned.current === problem) return;
    warned.current = problem;
    console.warn(
      `${name}: ${MESSAGES[problem]} keyField ("${String(keyField)}"). La selección, la expansión y las ` +
        "keys de React se mezclan entre filas. Pasa keyField con el campo que identifica a cada fila."
    );
  }, [name, rows, keyField]);
};
