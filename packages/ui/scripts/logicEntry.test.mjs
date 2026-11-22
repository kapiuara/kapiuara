/*
 * El contrato de `@kapiuara/ui/logic`: lo que exporta NO puede necesitar React.
 *
 * Es la promesa entera del subpaquete. Si se rompe, no rompe acá: rompe en el consumidor que lo
 * importó desde un script de Node o un backend, con un error de módulo que no dice nada de esto.
 * Por eso el barril se DERIVA del grafo de imports y este test lo verifica en las dos direcciones:
 * que nada de lo que exporta llegue a React, y que no se le haya quedado afuera algo que podría
 * estar (un archivo de lógica que alguien sumó y nadie regeneró).
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  conjuntoDelArchivo,
  conjuntoEsperado,
  deprecadoEnLaFuente,
  importaReact,
  leerFuente,
  modulosSinReact,
  origenDeCadaExport
} from "./logicEntry.mjs";

const SRC = join(import.meta.dirname, "..", "src");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });

describe("importaReact", () => {
  it("ve el import de react y el de react-dom, con o sin subruta", () => {
    expect(importaReact('import { useState } from "react";')).toBe(true);
    expect(importaReact('import x from "react-dom/client";')).toBe(true);
    expect(importaReact('import type { Ref } from "react";')).toBe(true);
  });

  it("NO confunde un paquete que empieza igual", () => {
    // `react-hook-form` no es React, y un `startsWith` ingenuo diría que sí.
    expect(importaReact('import { useForm } from "react-hook-form";')).toBe(false);
    expect(importaReact('import { x } from "./reactish";')).toBe(false);
  });
});

describe("modulosSinReact", () => {
  it("arrastra React por los imports TRANSITIVOS, no sólo los directos", () => {
    /* Es el caso que se escapa mirando sólo la primera línea de cada archivo: un módulo de lógica
       limpio que importa otro que sí usa React. */
    const archivos = {
      "/a/puro.ts": 'export const x = 1;',
      "/a/usaHook.ts": 'import { useState } from "react";\nexport const y = 2;',
      "/a/intermedio.ts": 'from "./usaHook";\nexport const z = 3;',
      "/a/parece.ts": 'from "./intermedio";\nexport const w = 4;'
    };
    expect(modulosSinReact(archivos)).toEqual(["/a/puro.ts"]);
  });

  it("un ciclo entre módulos puros no los ensucia ni cuelga", () => {
    const archivos = { "/a/uno.ts": 'from "./dos";', "/a/dos.ts": 'from "./uno";' };
    expect(modulosSinReact(archivos)).toEqual(["/a/dos.ts", "/a/uno.ts"]);
  });

  it("un ciclo que toca React ensucia a los dos", () => {
    const archivos = {
      "/a/uno.ts": 'from "./dos";',
      "/a/dos.ts": 'import { useRef } from "react";\nfrom "./uno";'
    };
    expect(modulosSinReact(archivos)).toEqual([]);
  });
});

describe("origenDeCadaExport", () => {
  const resolver = (_d, id) => id;

  it("un JSDoc con COMAS no corre el `@deprecated` al nombre de al lado", () => {
    /* El bug que esto fija descartó 109 exports buenos y dejó pasar tres deprecados: partiendo la
       lista por coma, un JSDoc se parte en pedazos y el `@deprecated` queda pegado a otro nombre. */
    const barriles = {
      "index.ts": `export {
  /** @deprecated Interno; usa otra cosa, en su lugar, antes de 1.0. */
  viejo,
  nuevo,
  PANEL_MAX
} from "./x";`
    };
    const origen = origenDeCadaExport(barriles, resolver);
    expect(origen.has("viejo")).toBe(false);
    expect(origen.get("nuevo")).toBe("./x");
    expect(origen.get("PANEL_MAX")).toBe("./x");
  });

  it("un `export type` no entra: no existe en runtime", () => {
    const barriles = { "index.ts": 'export type { KapiCosa } from "./x";\nexport { f } from "./x";' };
    const origen = origenDeCadaExport(barriles, resolver);
    expect(origen.has("KapiCosa")).toBe(false);
    expect(origen.get("f")).toBe("./x");
  });

  it("un `a as b` se queda con el nombre de ADENTRO del módulo", () => {
    const barriles = { "index.ts": 'export { corto as KapiLargo } from "./x";' };
    expect(origenDeCadaExport(barriles, resolver).get("corto")).toBe("./x");
  });
});

describe("deprecadoEnLaFuente", () => {
  it("ve el `@deprecated` de la declaración, que el barril no muestra", () => {
    // `resolveOpen` es exactamente este caso: limpio en el barril, deprecado en su fuente.
    const texto = "/** @deprecated Usa otra. */\nexport const resolveOpen = () => 1;";
    expect(deprecadoEnLaFuente(texto, "resolveOpen")).toBe(true);
  });

  it("no se contagia del JSDoc de la declaración ANTERIOR", () => {
    const texto = `/** @deprecated Vieja. */
export const vieja = () => 1;

/** La buena. */
export const buena = () => 2;`;
    expect(deprecadoEnLaFuente(texto, "vieja")).toBe(true);
    expect(deprecadoEnLaFuente(texto, "buena")).toBe(false);
  });

  it("un nombre que no está declarado ahí no es deprecado", () => {
    expect(deprecadoEnLaFuente("export const otra = 1;", "falta")).toBe(false);
  });
});

describe("`@kapiuara/ui/logic` cumple lo que promete", () => {
  const archivos = leerFuente(walk, SRC);
  const sinReact = new Set(modulosSinReact(archivos));

  it("ningún módulo que exporta llega a React, por ningún camino", () => {
    const barril = readFileSync(join(SRC, "logic.ts"), "utf8");
    const rutas = [...barril.matchAll(/from "\.\/([^"]+)"/g)].map(([, r]) => r);
    expect(rutas.length).toBeGreaterThan(0);
    const sucios = rutas.filter((r) => {
      const ts = join(SRC, r + ".ts");
      const tsx = join(SRC, r + ".tsx");
      const real = sinReact.has(ts) || sinReact.has(tsx);
      return !real;
    });
    expect(sucios, "estos módulos llegan a React y no pueden salir por /logic").toEqual([]);
  });

  it("está al día con el grafo: nada de más y nada de menos", () => {
    // Si falla: `node scripts/gen-logic-entry.mjs`. Se regenera, no se edita a mano.
    // Llama a la MISMA función que el generador: con una copia propia, el test se desincroniza y
    // queda verde mientras el archivo generado está mal.
    const publicos = new Set(
      [...readFileSync(join(SRC, "publicApi.test.ts"), "utf8").matchAll(/"([^"]+)"/g)].map(
        ([, n]) => n
      )
    );
    const esperado = conjuntoEsperado(archivos, SRC, publicos);
    expect(esperado.size).toBeGreaterThan(0);
    /* Se comparan los CONJUNTOS, no los bytes: Prettier reescribe el archivo generado después de
       generarlo y partiría la comparación por el formateo en vez de por el contenido. */
    const actual = conjuntoDelArchivo(readFileSync(join(SRC, "logic.ts"), "utf8"));
    expect(
      Object.fromEntries(actual),
      "corré `node scripts/gen-logic-entry.mjs`"
    ).toEqual(Object.fromEntries(esperado));
  });
});
