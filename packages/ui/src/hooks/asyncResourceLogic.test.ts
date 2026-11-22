import { describe, expect, it } from "vitest";
import { depsChanged } from "./asyncResourceLogic";

describe("depsChanged", () => {
  it("la primera vez siempre cambió: no hay con qué comparar", () => {
    expect(depsChanged(null, [])).toBe(true);
    expect(depsChanged(null, [1])).toBe(true);
  });

  it("mismos valores, no cambió", () => {
    expect(depsChanged([1, "a"], [1, "a"])).toBe(false);
    expect(depsChanged([], [])).toBe(false);
  });

  it("un valor distinto, cambió", () => {
    expect(depsChanged([1], [2])).toBe(true);
    expect(depsChanged([1, "a"], [1, "b"])).toBe(true);
  });

  it("distinto largo, cambió", () => {
    expect(depsChanged([1], [1, 2])).toBe(true);
    expect(depsChanged([1, 2], [1])).toBe(true);
  });

  it("compara por IDENTIDAD, no por contenido", () => {
    /* Es la misma regla que `useEffect`, y es la que el consumidor ya conoce. Dos objetos con los
       mismos campos son dependencias distintas; serializar con JSON los daría por iguales y una
       carga real no se dispararía. */
    expect(depsChanged([{ id: 1 }], [{ id: 1 }])).toBe(true);
    const mismo = { id: 1 };
    expect(depsChanged([mismo], [mismo])).toBe(false);
  });

  it("sobrevive a lo que `JSON.stringify` rompe", () => {
    // Un `Date`, un `Map` y una referencia circular: serializando, el primero y el segundo se
    // confunden entre sí y el tercero tira una excepción adentro de un hook.
    const fecha = new Date(0);
    expect(depsChanged([fecha], [fecha])).toBe(false);
    expect(depsChanged([new Date(0)], [new Date(0)])).toBe(true);
    const circular: Record<string, unknown> = {};
    circular.yo = circular;
    expect(() => depsChanged([circular], [circular])).not.toThrow();
    expect(depsChanged([circular], [circular])).toBe(false);
  });

  it("`NaN` consigo mismo no cambió, y `0` y `-0` sí", () => {
    // `Object.is`, no `===`: con `===` un `NaN` recargaría en cada render, para siempre.
    expect(depsChanged([NaN], [NaN])).toBe(false);
    expect(depsChanged([0], [-0])).toBe(true);
  });

  it("`undefined` y `null` son valores, no ausencia", () => {
    expect(depsChanged([undefined], [undefined])).toBe(false);
    expect(depsChanged([undefined], [null])).toBe(true);
  });
});
