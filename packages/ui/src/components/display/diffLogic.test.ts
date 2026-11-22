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

/**
 * La distancia de edición por líneas (sólo agregar y quitar), con la tabla de programación
 * dinámica: la referencia LENTA y obvia contra la que se mide si Myers encontró el mínimo.
 *
 * Es justo la tabla O(n·m) que el motor existe para no usar; acá se la puede pagar porque los
 * textos del test son de doce líneas.
 */
const distanciaMinima = (a: readonly string[], b: readonly string[]): number => {
  let previo = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const actual = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      actual[j] =
        a[i - 1] === b[j - 1]
          ? (previo[j - 1] as number) + 1
          : Math.max(previo[j] as number, actual[j - 1] as number);
    }
    previo = actual;
  }
  return a.length + b.length - 2 * (previo[b.length] as number);
};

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
      expect(r.before.join("\n")).toBe(antes);
      expect(r.after.join("\n")).toBe(despues);
    }
  });

  it("INVARIANTE sobre 200 pares al azar: reconstruye y da EXACTAMENTE el mínimo", () => {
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
      /* Antes acá se exigía `cambios <= base.length + otro.length`, que es una cota que CUALQUIER
         diff cumple —incluso uno que marque todo quitado y todo agregado—, así que el título
         prometía una prueba de minimalidad que el test no hacía. Ahora se compara contra la
         distancia de edición real: Myers tiene que dar EXACTAMENTE el mínimo, no «como máximo
         el peor caso». */
      const cambios = d.filter((l) => l.kind !== "equal").length;
      expect(cambios, `cambios de ${JSON.stringify([antes, despues])}`).toBe(
        distanciaMinima(base, otro)
      );
    }
  });
});

describe("el techo de diferencias", () => {
  it("con más diferencias que el techo devuelve el diff trivial, no cuelga la pestaña", () => {
    /* El `trace` de Myers guarda el frente de ondas de CADA paso, así que la memoria es O(D²) y no
       lineal: medido, D=4000 son 1554 ms y 595 MB, y dos páginas de 5.000 líneas sin relación
       extrapolan a ~10 s y ~3,7 GB adentro del render. Pasado el techo se contesta el diff trivial,
       que NO es mínimo pero sí correcto: de él se reconstruyen los dos textos. */
    /* Los dos textos comparten 50 líneas A PROPÓSITO: con dos textos sin nada en común el diff
       mínimo YA ES el trivial, y el test no distinguiría una cosa de la otra. Con las comunes, el
       techo se nota: pasado el techo no sobrevive ni una línea igual. */
    const comun = Array.from({ length: 50 }, (_, i) => `igual ${i}`);
    const a = [...comun, ...Array.from({ length: 600 }, (_, i) => `A linea ${i}`)];
    const b = [...comun, ...Array.from({ length: 600 }, (_, i) => `B linea ${i}`)];
    const d = diffLines(a.join("\n"), b.join("\n"));
    expect(d.some((l) => l.kind === "equal")).toBe(false);
    expect(d.filter((l) => l.kind === "remove").map((l) => l.text)).toEqual(a);
    expect(d.filter((l) => l.kind === "add").map((l) => l.text)).toEqual(b);
    // El invariante que importa sigue valiendo aunque el camino no sea el mínimo.
    const r = reconstruir(d);
    expect(r.before).toEqual(a);
    expect(r.after).toEqual(b);
  });

  it("justo por debajo del techo sigue buscando el camino mínimo", () => {
    // 400 líneas distintas de cada lado son D=800, por debajo de 1000: no se rinde.
    const comun = Array.from({ length: 50 }, (_, i) => `igual ${i}`);
    const a = [...comun, ...Array.from({ length: 400 }, (_, i) => `A ${i}`)];
    const b = [...comun, ...Array.from({ length: 400 }, (_, i) => `B ${i}`)];
    const d = diffLines(a.join("\n"), b.join("\n"));
    expect(d.filter((l) => l.kind === "equal")).toHaveLength(50);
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

describe("diffHunks: la ventana, contra su definición", () => {
  /* El armado de la ventana pasó de «por cada cambio marco todo su entorno» a un barrido con
     cursor. No cambia el resultado —por eso este test no tiene un RED—, así que en vez de
     comparar contra otra implementación, que se desactualiza, se fija la propiedad que DEFINE la
     ventana: una línea se muestra si y sólo si está a `context` o menos de algún cambio. Y que no
     se pierda ni se duplique ninguna línea en el reparto entre mostradas y ocultas. */
  const casos: [number, number][] = [
    [0, 0],
    [1, 0],
    [2, 1],
    [3, 3],
    [40, 0],
    [40, 2],
    [40, 7],
    [40, Infinity]
  ];
  for (const [largoTexto, context] of casos) {
    it(`${largoTexto} líneas con context=${context}`, () => {
      let semilla = 7919 + largoTexto;
      const azar = () => {
        semilla = (semilla * 1103515245 + 12345) % 2147483648;
        return semilla / 2147483648;
      };
      const base = Array.from({ length: largoTexto }, (_, i) => `l${i}`);
      const otro = base.map((l) => (azar() > 0.85 ? `${l}-X` : l));
      const lines = diffLines(base.join("\n"), otro.join("\n"));
      const hunks = diffHunks(lines, context);

      const mostradas = new Set(hunks.flatMap((h) => h.lines).map((l) => lines.indexOf(l)));
      for (let i = 0; i < lines.length; i++) {
        const cerca = lines.some(
          (l, j) => l.kind !== "equal" && Math.abs(i - j) <= context
        );
        expect(mostradas.has(i), `índice ${i}`).toBe(cerca);
      }
      // El reparto sólo existe si hay tramos: sin ningún cambio no se dibuja nada y no hay nada
      // que repartir. (Con textos cortos el azar puede no cambiar ninguna línea.)
      if (hunks.length === 0) {
        expect(mostradas.size).toBe(0);
      } else {
        const ocultas =
          hunks.reduce((n, h) => n + h.skipped, 0) + (hunks.at(-1)?.skippedAfter ?? 0);
        expect(mostradas.size + ocultas).toBe(lines.length);
      }
    });
  }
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
