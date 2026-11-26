// Regenera `src/logic.ts` desde el grafo de imports. Lo verifica `scripts/logicEntry.test.mjs`.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { stdout } from "node:process";
import { conjuntoEsperado, leerFuente, textoDelBarril } from "./logicEntry.mjs";

const SRC = join(import.meta.dirname, "..", "src");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });

const archivos = leerFuente(walk, SRC);
// `publicApi.test.ts` queda fuera de `leerFuente` (que filtra los tests), así que se lee aparte:
// es la lista fijada de la superficie pública y acá es la fuente de qué nombres pueden salir.
const publicos = new Set(
  [...readFileSync(join(SRC, "publicApi.test.ts"), "utf8").matchAll(/"([^"]+)"/g)].map(([, n]) => n)
);
const conjunto = conjuntoEsperado(archivos, SRC, publicos);
const cuerpo = textoDelBarril(conjunto);

const cabecera = `/*
 * \`@kapiuara/ui/logic\`: la parte de la librería que NO necesita React.
 *
 * ESTE ARCHIVO SE GENERA. No lo edites a mano: \`node scripts/gen-logic-entry.mjs\`, y
 * \`scripts/logicEntry.test.mjs\` lo verifica en cada \`pnpm check\`.
 *
 * Qué resuelve: hoy usar \`isValidCuit\` en un script, un backend o el test de otra app obliga a
 * importar el barrel entero y con él React. Estas son reglas que no cambian con el tiempo —el
 * dígito verificador del CUIT, el formato de moneda, el diff, el contraste WCAG— y que cada front
 * termina reescribiendo porque traerlas sale demasiado caro.
 *
 * El conjunto se DERIVA del grafo de imports: todo export público cuyo módulo no llega a React por
 * ningún camino. Escrito a mano se desincronizaría en el primer \`import { useState }\` que alguien
 * agregue a un archivo de lógica, y el subpaquete rompería en el consumidor y no acá.
 */

`;
/*
 * Se formatea con prettier ACA, no después a mano.
 *
 * El generador emite las líneas con el largo que le sale, y el `format:check` del gate rechaza las
 * que pasan el ancho: o sea que cada regeneración dejaba `pnpm check` en rojo por una razón que no
 * tiene nada que ver con el contenido, y había que acordarse de correr `prettier --write` encima.
 * Un paso manual que hay que recordar después de un comando automático se olvida; y el modo de
 * falla es ruidoso pero inútil, porque el mensaje habla de estilo y el que lo lee viene de tocar
 * exports.
 *
 * Es síncrono a propósito: `prettier.format` devuelve una promesa desde la 3, y este script es un
 * `writeFileSync` de punta a punta. El binario ya está instalado como devDependency.
 */
const salida = cabecera + cuerpo;
writeFileSync(join(SRC, "logic.ts"), salida);
execFileSync(
  "node",
  [
    join(import.meta.dirname, "..", "node_modules/prettier/bin/prettier.cjs"),
    "--write",
    join(SRC, "logic.ts")
  ],
  {
    stdio: "ignore"
  }
);
const total = [...conjunto.values()].reduce((a, n) => a + n.length, 0);
stdout.write(`src/logic.ts: ${total} exports desde ${conjunto.size} módulos\n`);
