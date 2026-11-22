/*
 * Diferencia por líneas, con el algoritmo de Myers. Sin dependencias: la regla de cero deps de
 * runtime vale también para esto, y un diff de líneas entra en cien líneas de código.
 *
 * Por qué Myers y no "la subsecuencia común más larga con programación dinámica": la tabla de PD
 * es O(n·m) en MEMORIA, así que dos archivos de 5.000 líneas piden 25 millones de celdas. Myers es
 * O(n+m) de memoria por paso y O((n+m)·D) de tiempo, con D = cantidad de diferencias; en el caso
 * que importa —dos versiones parecidas de un documento— D es chico y es casi lineal.
 */

/** Qué le pasó a una línea entre `before` y `after`. */
export type KapiDiffKind = "equal" | "add" | "remove";

/** Una línea del resultado, con su número en cada lado (`null` si no existe de ese lado). */
export type KapiDiffLine = {
  /** Si la línea se mantiene, se agrega o se quita. */
  kind: KapiDiffKind;
  /** Número de línea en `before`, desde 1. `null` en una línea agregada. */
  before: number | null;
  /** Número de línea en `after`, desde 1. `null` en una línea quitada. */
  after: number | null;
  /** El texto de la línea, sin el salto. */
  text: string;
};

/** Un tramo del resultado: líneas seguidas, con el aviso de cuántas se saltearon antes. */
export type KapiDiffHunk = {
  /** Las líneas del tramo, en orden. */
  lines: KapiDiffLine[];
  /** Cuántas líneas iguales quedaron ocultas ANTES de este tramo. 0 en el primero si no se cortó. */
  skipped: number;
  /**
   * Cuántas líneas iguales quedaron ocultas DESPUÉS de este tramo. Sólo el último puede traerlo
   * distinto de 0: sin esto, las ocultas del final se contaban y se tiraban, y la vista parecía
   * terminar en el último cambio.
   */
  skippedAfter: number;
};

/*
 * Parte por `\n` Y por `\r\n`: partir sólo por `\n` deja el retorno de carro pegado al final de
 * cada línea, con lo que comparar la versión de Windows de un documento con la de Unix marca el
 * archivo ENTERO como cambiado, y el retorno además viaja adentro del texto que se dibuja.
 */
const lineas = (texto: string): string[] => (texto === "" ? [] : texto.split(/\r?\n/));

/**
 * El camino de Myers entre dos listas, como la secuencia de operaciones.
 *
 * `trace` guarda una copia del frente de ondas por cada `d`, y al final se camina hacia atrás para
 * reconstruir qué pasó. Es la parte que la gente saltea escribiendo sólo el largo de la
 * subsecuencia común: sin el trace se sabe CUÁNTO cambió y no QUÉ cambió.
 */
const caminoDeMyers = (a: readonly string[], b: readonly string[]): KapiDiffKind[] => {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const v = new Map<number, number>([[1, 0]]);
  const trace: Map<number, number>[] = [];

  for (let d = 0; d <= max; d++) {
    trace.push(new Map(v));
    for (let k = -d; k <= d; k += 2) {
      // Bajar (consumir de `b`) cuando no hay camino a la izquierda o el de arriba llegó más lejos.
      const bajar = k === -d || (k !== d && (v.get(k - 1) ?? 0) < (v.get(k + 1) ?? 0));
      let x = bajar ? (v.get(k + 1) ?? 0) : (v.get(k - 1) ?? 0) + 1;
      let y = x - k;
      // La diagonal: todas las líneas iguales seguidas salen gratis, y es de donde Myers saca su
      // velocidad en textos parecidos.
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v.set(k, x);
      if (x >= n && y >= m) return reconstruir(trace, a, b, d);
    }
  }
  /* c8 ignore next -- inalcanzable: a `d = n + m` siempre se llegó al final */
  return [];
};

/** Camina el trace hacia atrás y devuelve las operaciones en orden. */
const reconstruir = (
  trace: readonly Map<number, number>[],
  a: readonly string[],
  b: readonly string[],
  d0: number
): KapiDiffKind[] => {
  const ops: KapiDiffKind[] = [];
  let x = a.length;
  let y = b.length;
  for (let d = d0; d > 0; d--) {
    const v = trace[d] as Map<number, number>;
    const k = x - y;
    const bajar = k === -d || (k !== d && (v.get(k - 1) ?? 0) < (v.get(k + 1) ?? 0));
    const kAnterior = bajar ? k + 1 : k - 1;
    const xAnterior = v.get(kAnterior) ?? 0;
    const yAnterior = xAnterior - kAnterior;
    while (x > xAnterior && y > yAnterior) {
      ops.push("equal");
      x--;
      y--;
    }
    ops.push(bajar ? "add" : "remove");
    x = xAnterior;
    y = yAnterior;
  }
  while (x > 0 && y > 0) {
    ops.push("equal");
    x--;
    y--;
  }
  return ops.reverse();
};

/**
 * La diferencia línea por línea entre dos textos.
 *
 * El orden dentro de un bloque cambiado es **primero lo que se quita y después lo que se agrega**,
 * que es como se lee un diff en todos lados. Myers emite las operaciones mezcladas según por dónde
 * pasó el camino, así que cada bloque se reordena al armarlo.
 */
export const diffLines = (before: string, after: string): KapiDiffLine[] => {
  const a = lineas(before);
  const b = lineas(after);
  const ops = caminoDeMyers(a, b);
  const out: KapiDiffLine[] = [];
  let i = 0;
  let j = 0;
  let k = 0;

  while (k < ops.length) {
    if (ops[k] === "equal") {
      out.push({ kind: "equal", before: i + 1, after: j + 1, text: a[i] as string });
      i++;
      j++;
      k++;
      continue;
    }
    // Un bloque cambiado: se juntan todas las operaciones seguidas y se emiten agrupadas.
    const quitadas: KapiDiffLine[] = [];
    const agregadas: KapiDiffLine[] = [];
    while (k < ops.length && ops[k] !== "equal") {
      if (ops[k] === "remove") {
        quitadas.push({ kind: "remove", before: i + 1, after: null, text: a[i] as string });
        i++;
      } else {
        agregadas.push({ kind: "add", before: null, after: j + 1, text: b[j] as string });
        j++;
      }
      k++;
    }
    out.push(...quitadas, ...agregadas);
  }
  return out;
};

/**
 * Acota `context` al dominio que tiene sentido.
 *
 * Un negativo o un `NaN` daban vuelta el rango (`desde` > `hasta`), no marcaban NINGUNA línea y el
 * `[]` resultante lo dibuja el componente como «No hay diferencias.»: una respuesta MAL, no una
 * respuesta vacía. Un valor fuera de dominio se acota; no se convierte en una mentira.
 */
const ventana = (context: number): number =>
  context === Infinity ? Infinity : Number.isFinite(context) ? Math.max(0, Math.trunc(context)) : 0;

/**
 * Corta el resultado en tramos, dejando `context` líneas iguales alrededor de cada cambio.
 *
 * Sin esto, comparar dos versiones de un documento largo muestra el documento entero con tres
 * líneas en rojo en el medio. `skipped` dice cuántas se ocultaron antes de cada tramo, para poder
 * dibujar el "… 42 líneas sin cambios".
 *
 * Con `context: Infinity` devuelve un solo tramo con todo, que es lo que quiere una vista completa.
 */
export const diffHunks = (lines: readonly KapiDiffLine[], context = 3): KapiDiffHunk[] => {
  if (lines.length === 0) return [];
  const ctx = ventana(context);
  const interesa = new Set<number>();
  /* Barrido con cursor, no «por cada cambio marco todo su entorno»: los cambios vienen en orden
     creciente y cada uno marca un rango contiguo, así que todo lo que está por debajo del cursor
     ya está marcado y no hace falta volver a pisarlo. Sin el cursor, con el `context={Infinity}`
     que la documentación recomienda, CADA cambio marcaba el documento entero: O(cambios × n), unos
     25 millones de inserciones para reescribir un documento de 5.000 líneas, y encima en el camino
     del render. Con el cursor cada índice se marca una sola vez: O(n + cambios). */
  let cursor = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    if (lines[idx]?.kind === "equal") continue;
    const desde = Math.max(cursor, idx - ctx);
    const hasta = Math.min(lines.length - 1, idx + ctx);
    for (let x = desde; x <= hasta; x++) interesa.add(x);
    cursor = Math.max(cursor, hasta + 1);
  }
  if (interesa.size === 0) return [];

  const hunks: KapiDiffHunk[] = [];
  let actual: KapiDiffLine[] = [];
  let ocultasAntes = 0;
  let corridaOculta = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    if (interesa.has(idx)) {
      if (actual.length === 0) ocultasAntes = corridaOculta;
      corridaOculta = 0;
      actual.push(lines[idx] as KapiDiffLine);
    } else {
      if (actual.length > 0) {
        hunks.push({ lines: actual, skipped: ocultasAntes, skippedAfter: 0 });
        actual = [];
      }
      corridaOculta++;
    }
  }
  if (actual.length > 0) hunks.push({ lines: actual, skipped: ocultasAntes, skippedAfter: 0 });
  // La corrida que quedó colgando al salir del bucle son las ocultas del FINAL, y van en el
  // último tramo. Antes se contaban y se perdían acá.
  const ultimo = hunks[hunks.length - 1];
  if (ultimo !== undefined) ultimo.skippedAfter = corridaOculta;
  return hunks;
};

/** Una fila de la vista lado a lado: puede faltar de un lado. */
export type KapiDiffRow = {
  /** La línea de la izquierda (`before`), o `null` si de ese lado no hay. */
  left: KapiDiffLine | null;
  /** La línea de la derecha (`after`), o `null` si de ese lado no hay. */
  right: KapiDiffLine | null;
};

/**
 * Pasa un tramo a filas de dos columnas, emparejando lo quitado con lo agregado.
 *
 * Emparejar importa: con tres líneas quitadas y tres agregadas se quiere verlas enfrentadas, no
 * seis filas con huecos. Cuando los conteos no coinciden, el lado corto queda en `null`.
 */
export const diffRows = (lines: readonly KapiDiffLine[]): KapiDiffRow[] => {
  const rows: KapiDiffRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i] as KapiDiffLine;
    if (l.kind === "equal") {
      rows.push({ left: l, right: l });
      i++;
      continue;
    }
    const quitadas: KapiDiffLine[] = [];
    const agregadas: KapiDiffLine[] = [];
    while (i < lines.length && lines[i]?.kind !== "equal") {
      const cur = lines[i] as KapiDiffLine;
      (cur.kind === "remove" ? quitadas : agregadas).push(cur);
      i++;
    }
    for (let x = 0; x < Math.max(quitadas.length, agregadas.length); x++) {
      rows.push({ left: quitadas[x] ?? null, right: agregadas[x] ?? null });
    }
  }
  return rows;
};
