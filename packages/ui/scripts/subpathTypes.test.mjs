import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Una entrada declarada SÓLO en `exports` no la ve `moduleResolution: node`, y nadie se entera.
 *
 * Qué pasó: `@kapiuara/ui/logic` salió con su entrada en `exports` y nada más. `exports` es un
 * campo que la resolución vieja de TypeScript —la que todavía usan los proyectos con
 * `"moduleResolution": "node"`— no entiende, así que para ella la subruta no existe: no resuelve
 * ni a tipos ni a JS. `attw` lo marcaba `node10 💀 Resolution failed`. La entrada principal no
 * tiene el problema porque la agarra el `types` de la raíz del `package.json`, y por eso el
 * defecto entra siempre por una subruta nueva.
 *
 * Lo que lo volvió caro: el único gate que lo veía era `pnpm --filter @kapiuara/ui check:package`,
 * que necesita build + empaquetar el tarball y por eso NO está en `pnpm check` —corre sólo en el
 * CI—. Con las Actions sin cuota desde el 21/11, ninguna corrida llegó a ejecutar un paso, así que
 * la rama estuvo en rojo acá durante días con todo lo demás en verde. Mismo modo de falla que
 * motivó el sello de las baselines: un gate que sólo corre en un lugar deja de correr cuando ese
 * lugar se apaga.
 *
 * Y la convención ya existía: `@kapiuara/access` declara `typesVersions` para sus `./core` y
 * `./nav` desde que se publicó. `/logic` simplemente se la salteó, y nada lo dijo.
 *
 * Por eso este gate vive acá y no en el tarball: es leer dos campos de un JSON, cuesta
 * milisegundos y entra en `pnpm check`. No reemplaza a `attw`, que mira lo EMITIDO y ve cosas que
 * el fuente no puede ver; lo adelanta, que es la mitad barata del mismo chequeo. Dos niveles, como
 * los dos gates de `/logic`.
 */

/** Dónde viven los paquetes, visto desde `packages/ui/scripts`. */
const PAQUETES = join(import.meta.dirname, "../..");

/**
 * Las subrutas de `exports` que entregan TIPOS.
 *
 * Se dejan afuera `.` —la resuelve el `types` de la raíz— y todo lo que sirve un archivo suelto
 * (`"./styles.css": "./dist/kapi.css"`, `"./package.json"`): son strings, no objetos con
 * condiciones, y no hay tipos que encontrar.
 */
export const subrutasConTipos = (pkg) =>
  Object.entries(pkg.exports ?? {})
    .filter(([ruta]) => ruta !== "." && ruta !== "./package.json")
    .filter(([, destino]) => typeof destino?.types === "string")
    .map(([ruta, destino]) => ({ ruta, tipos: destino.types }));

/**
 * Las subrutas que `moduleResolution: node` no va a poder resolver.
 *
 * El `typesVersions` tiene que nombrar la subruta SIN el `./` y apuntar al mismo `.d.ts` que
 * declara `exports`: apuntar a otro lado es peor que no apuntar, porque pasa el chequeo de
 * existencia y entrega tipos de otra entrada.
 */
export const faltanEnTypesVersions = (pkg) => {
  const mapa = pkg.typesVersions?.["*"] ?? {};
  return subrutasConTipos(pkg)
    .filter(({ ruta, tipos }) => {
      const declarado = mapa[ruta.replace(/^\.\//, "")];
      return !Array.isArray(declarado) || !declarado.includes(tipos);
    })
    .map(({ ruta }) => ruta);
};

const paquetes = readdirSync(PAQUETES, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => join(PAQUETES, e.name, "package.json"))
  .filter((p) => {
    try {
      return !JSON.parse(readFileSync(p, "utf8")).private;
    } catch {
      return false;
    }
  });

describe("subrutas de `exports` y `moduleResolution: node`", () => {
  it("hay paquetes publicables que mirar", () => {
    // Si el descubrimiento se rompe, este archivo quedaría verde sin chequear NADA.
    expect(paquetes.length).toBeGreaterThanOrEqual(2);
  });

  for (const ruta of paquetes) {
    const pkg = JSON.parse(readFileSync(ruta, "utf8"));
    it(`${pkg.name}: cada subruta de \`exports\` está en \`typesVersions\``, () => {
      expect(faltanEnTypesVersions(pkg), `sin \`typesVersions\` en ${pkg.name}`).toEqual([]);
    });
  }
});

describe("faltanEnTypesVersions", () => {
  const conSubruta = (extra) => ({
    exports: {
      ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
      "./logic": { types: "./dist/logic.d.ts", import: "./dist/logic.js" },
      "./styles.css": "./dist/kapi.css",
      "./package.json": "./package.json"
    },
    ...extra
  });

  it("marca la subruta que no está declarada", () => {
    expect(faltanEnTypesVersions(conSubruta())).toEqual(["./logic"]);
  });

  it("la da por buena cuando `typesVersions` la nombra apuntando al mismo `.d.ts`", () => {
    const pkg = conSubruta({ typesVersions: { "*": { logic: ["./dist/logic.d.ts"] } } });
    expect(faltanEnTypesVersions(pkg)).toEqual([]);
  });

  it("APUNTAR A OTRO `.d.ts` no cuenta como declarada", () => {
    // Es peor que no declararla: pasa el chequeo de existencia y entrega los tipos de otra entrada.
    const pkg = conSubruta({ typesVersions: { "*": { logic: ["./dist/index.d.ts"] } } });
    expect(faltanEnTypesVersions(pkg)).toEqual(["./logic"]);
  });

  it("no pide nada para `.`, que la resuelve el `types` de la raíz", () => {
    const pkg = { exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js" } } };
    expect(faltanEnTypesVersions(pkg)).toEqual([]);
  });

  it("no pide nada para una subruta que sirve un archivo suelto", () => {
    const pkg = { exports: { "./styles.css": "./dist/kapi.css", "./base.css": "./dist/css/base.css" } };
    expect(subrutasConTipos(pkg)).toEqual([]);
    expect(faltanEnTypesVersions(pkg)).toEqual([]);
  });

  it("un paquete sin `exports` no rompe", () => {
    expect(faltanEnTypesVersions({})).toEqual([]);
  });
});
