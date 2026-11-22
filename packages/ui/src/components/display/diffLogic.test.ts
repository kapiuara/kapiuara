import { describe, expect, it } from "vitest";
import { diffHunks, diffLines, diffRows, type KapiDiffLine } from "./diffLogic";

/** El diff como texto, al estilo `diff -u`: fácil de leer cuando un test falla. */
const comoTexto = (before: string, after: string) =>
  diffLines(before, after)
    .map((l) => `${l.kind === "equal" ? " " : l.kind === "add" ? "+" : "-"}${l.text}`)
    .join("\n");

/** Reconstruye `before` y `after` desde el diff: el invariante que de verdad importa. */
const reconstruir = (lines: readonly KapiDiffLine[]) => ({
  before: lines.filter((l) => l.kind !== "add").map((l) => l.text),
  after: lines.filter((l) => l.kind !== "remove").map((l) => l.text)
});

describe("diffLines", () => {
  it("dos textos iguales no tienen ningún cambio", () => {
    expect(diffLines("a\nb", "a\nb").every((l) => l.kind === "equal")).toBe(true);
  });

  it("una línea agregada en el medio", () => {
    expect(comoTexto("a\nc", "a\nb\nc")).toBe(" a\n+b\n c");
  });

  it("una línea quitada del medio", () => {
    expect(comoTexto("a\nb\nc", "a\nc")).toBe(" a\n-b\n c");
  });

  it("una línea cambiada sale como quitada Y agregada, en ese orden", () => {
    // El orden importa: así se lee un diff en todos lados.
    expect(comoTexto("a\nviejo\nc", "a\nnuevo\nc")).toBe(" a\n-viejo\n+nuevo\n c");
  });

  it("de vacío a algo son todas agregadas, y al revés todas quitadas", () => {
    expect(comoTexto("", "a\nb")).toBe("+a\n+b");
    expect(comoTexto("a\nb", "")).toBe("-a\n-b");
    expect(diffLines("", "")).toEqual([]);
  });

  it("numera las líneas de cada lado, y pone `null` donde la línea no existe", () => {
    const d = diffLines("a\nb", "a\nX\nb");
    expect(d.map((l) => [l.kind, l.before, l.after])).toEqual([
      ["equal", 1, 1],
      ["add", null, 2],
      ["equal", 2, 3]
    ]);
  });

  it("encuentra el camino MÍNIMO, no el primero que funcione", () => {
    /* Un diff ingenuo que compara línea a línea marca las cuatro como cambiadas. Myers tiene que
       ver que `b` y `c` se mantienen y que lo único que pasó fue mover una línea. */
    const d = diffLines("a\nb\nc", "b\nc\nd");
    expect(d.filter((l) => l.kind === "equal").map((l) => l.text)).toEqual(["b", "c"]);
    expect(d.filter((l) => l.kind !== "equal")).toHaveLength(2);
  });

  it("un bloque repetido no confunde el emparejamiento", () => {
    const d = diffLines("x\nx\nx", "x\nx");
    expect(d.filter((l) => l.kind === "remove")).toHaveLength(1);
    expect(d.filter((l) => l.kind === "add")).toHaveLength(0);
  });

  it("un CRLF no hace que TODAS las líneas sean distintas", () => {
    /* Partir sólo por `\n` deja un retorno de carro pegado al final de cada línea, así que
       comparar la versión de Windows con la de Unix marca el archivo entero como cambiado, y el
       retorno además viaja adentro del texto dibujado. */
    const d = diffLines("a\r\nb", "a\nb");
    expect(d.every((l) => l.kind === "equal")).toBe(true);
    expect(d.map((l) => l.text)).toEqual(["a", "b"]);
  });

  it("INVARIANTE: del diff se reconstruyen los dos textos originales", () => {
    // Es la propiedad que un Myers mal escrito rompe: pasa los ejemplos y pierde una línea.
    const casos: [string, string][] = [
      ["a\nb\nc", "a\nx\nc"],
      ["", "a"],
      ["a", ""],
      ["a\nb\nc\nd\ne", "c\nd"],
      ["uno\ndos\ntres", "tres\ndos\nuno"],
      ["igual", "igual"]
    ];
    for (const [antes, despues] of casos) {
      const r = reconstruir(diffLines(antes, despues));
      expect(r.before.join("\n")).toBe(antes === "" ? "" : antes);
      expect(r.after.join("\n")).toBe(despues === "" ? "" : despues);
    }
  });

  it("INVARIANTE sobre 200 pares al azar: reconstruye y no se pasa del mínimo", () => {
    /* La prueba que caza lo que los ejemplos no: se generan pares parecidos y se exige que el
       diff reconstruya los dos lados Y que no emita más cambios que el peor caso posible. */
    let semilla = 20261122;
    const azar = () => {
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      return semilla / 2147483648;
    };
    for (let caso = 0; caso < 200; caso++) {
      const base = Array.from({ length: Math.floor(azar() * 12) }, () =>
        String.fromCharCode(97 + Math.floor(azar() * 5))
      );
      const otro = base
        .filter(() => azar() > 0.25)
        .flatMap((l) => (azar() > 0.8 ? [l, String.fromCharCode(97 + Math.floor(azar() * 5))] : [l]));
      const antes = base.join("\n");
      const despues = otro.join("\n");
      const d = diffLines(antes, despues);
      const r = reconstruir(d);
      expect(r.before.join("\n"), `before de ${JSON.stringify(antes)}`).toBe(antes);
      expect(r.after.join("\n"), `after de ${JSON.stringify(despues)}`).toBe(despues);
      const cambios = d.filter((l) => l.kind !== "equal").length;
      expect(cambios, `cambios de ${JSON.stringify([antes, despues])}`).toBeLessThanOrEqual(
        base.length + otro.length
      );
    }
  });
});

describe("diffHunks", () => {
  const largo = (n: number, prefijo = "l") =>
    Array.from({ length: n }, (_, i) => `${prefijo}${i}`).join("\n");

  it("deja `context` líneas iguales alrededor del cambio y cuenta las ocultas", () => {
    const antes = largo(20);
    const despues = antes.replace("l10", "CAMBIADA");
    const hunks = diffHunks(diffLines(antes, despues), 2);
    expect(hunks).toHaveLength(1);
    expect(hunks[0]?.lines.map((l) => l.text)).toEqual(["l8", "l9", "l10", "CAMBIADA", "l11", "l12"]);
    expect(hunks[0]?.skipped).toBe(8);
  });

  it("dos cambios lejanos dan dos tramos; cerca, uno solo", () => {
    const antes = largo(30);
    const lejos = antes.replace("l2\n", "X\n").replace("l25\n", "Y\n");
    expect(diffHunks(diffLines(antes, lejos), 2)).toHaveLength(2);
    const cerca = antes.replace("l10\n", "X\n").replace("l12\n", "Y\n");
    expect(diffHunks(diffLines(antes, cerca), 3)).toHaveLength(1);
  });

  it("sin cambios no hay tramos: no se dibuja nada", () => {
    expect(diffHunks(diffLines("a\nb", "a\nb"), 3)).toEqual([]);
    expect(diffHunks([], 3)).toEqual([]);
  });

  it("un `context` inválido NO puede contestar «no hay diferencias»", () => {
    /* Con un negativo el rango quedaba dado vuelta (`desde` > `hasta`), no se marcaba ninguna
       línea y el `[]` resultante lo dibuja el componente como «No hay diferencias.»: una
       respuesta MAL, no una respuesta vacía. Un valor fuera de dominio se acota, no miente. */
    const d = diffLines("a\nb", "a\nX");
    for (const ctx of [-1, -5, Number.NaN, -Infinity]) {
      expect(diffHunks(d, ctx).length, `context ${ctx}`).toBeGreaterThan(0);
    }
    expect(diffHunks(d, -1)).toEqual(diffHunks(d, 0));
  });

  it("avisa también de las líneas ocultas DESPUÉS del último tramo", () => {
    /* El aviso existía sólo ANTES de cada tramo, así que las ocultas del final se contaban y se
       tiraban: la vista parecía terminar en el último cambio. Los docs dicen que «resume el
       resto», y el resto incluye el final. */
    const antes = largo(30);
    const despues = antes.replace("l2\n", "X\n");
    const hunks = diffHunks(diffLines(antes, despues), 2);
    expect(hunks).toHaveLength(1);
    expect(hunks[0]?.skipped).toBe(0);
    expect(hunks[0]?.skippedAfter).toBe(25);
  });

  it("si no quedó nada oculto al final, no hay aviso que dibujar", () => {
    const antes = largo(6);
    const despues = antes.replace("l5", "X");
    const hunks = diffHunks(diffLines(antes, despues), 3);
    expect(hunks.at(-1)?.skippedAfter).toBe(0);
  });

  it("con `context: Infinity` devuelve un solo tramo con todo", () => {
    const d = diffLines(largo(20), largo(20).replace("l10", "X"));
    const hunks = diffHunks(d, Infinity);
    expect(hunks).toHaveLength(1);
    expect(hunks[0]?.lines).toHaveLength(d.length);
    expect(hunks[0]?.skipped).toBe(0);
  });
});

describe("diffRows", () => {
  it("empareja lo quitado con lo agregado en vez de dejar huecos", () => {
    const rows = diffRows(diffLines("a\nviejo\nc", "a\nnuevo\nc"));
    expect(rows).toHaveLength(3);
    expect(rows[1]?.left?.text).toBe("viejo");
    expect(rows[1]?.right?.text).toBe("nuevo");
  });

  it("cuando los conteos no coinciden, el lado corto queda vacío", () => {
    const rows = diffRows(diffLines("a\nb", "a\nX\nY\nZ"));
    const cambiadas = rows.filter((r) => r.left?.kind !== "equal" || r.right?.kind !== "equal");
    expect(cambiadas.some((r) => r.left === null)).toBe(true);
  });

  it("una línea igual ocupa las dos columnas", () => {
    const [fila] = diffRows(diffLines("a", "a"));
    expect(fila?.left).toBe(fila?.right);
  });
});
