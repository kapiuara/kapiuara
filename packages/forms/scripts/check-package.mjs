// Verificación del PAQUETE, no del fuente. Hermano del de `@kapiuara/ui` y `@kapiuara/access`.
//
// Todo lo demás del paquete verifica `src`: los tests corren contra el código, no contra `dist`.
// Esto mira el artefacto que el consumidor instala: que el `exports` sea correcto, que los tipos
// resuelvan en los cuatro modos de resolución, y qué viaja de verdad en el tarball.
//
// Corre sobre el TARBALL y no sobre el directorio: `files` decide qué viaja, y un archivo que
// existe en `dist` pero no entra al tarball es invisible si se mira la carpeta.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { exit, stderr, stdout } from "node:process";

const PKG = join(import.meta.dirname, "..");

/**
 * `cjs-resolves-to-esm` apagada a propósito: el paquete es ESM puro (`"type": "module"` y un
 * `exports` con `import` y sin `require`), así que un consumidor CommonJS necesita `import()`
 * dinámico y eso es la decisión, no un defecto. Si algún día se agrega una salida CJS, esta línea
 * se borra y la regla vuelve a tener sentido.
 */
const REGLAS_IGNORADAS = ["cjs-resolves-to-esm"];

if (!existsSync(join(PKG, "dist"))) {
  stderr.write("No hay dist/: corré `pnpm build` antes que esto.\n");
  exit(1);
}

// El LICENSE viaja en el tarball y es el único archivo que afirma derechos: si nombra otro
// paquete, el consumidor recibe un documento legal equivocado. Ya pasó en este repo: un LICENSE
// copiado de un paquete hermano salió publicado diciendo que cubría al otro.
const { name } = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));
const licencia = readFileSync(join(PKG, "LICENSE"), "utf8");
if (!licencia.includes(name)) {
  stderr.write(`El LICENSE no nombra a ${name}: nombra otro paquete, o ninguno.\n`);
  exit(1);
}

const USE_CLIENT = '"use client";';

/** Todo lo que importa un módulo ESM ya compilado: `from "x"`, `import "x"` e `import("x")`. */
const importsOf = (code) =>
  [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)].map((match) => match[1]);

/**
 * Recorre `dist` desde una entrada siguiendo los imports relativos. Devuelve los archivos a los que
 * llega y los paquetes que importa por el camino. Entre el fuente y `dist` está el bundler: un chunk
 * compartido o un `external` mal puesto no se ven mirando `src`.
 */
const alcance = (entrada) => {
  const archivos = new Set();
  const paquetes = new Set();
  const pendientes = [entrada];
  while (pendientes.length > 0) {
    const archivo = pendientes.pop();
    if (archivos.has(archivo)) continue;
    archivos.add(archivo);
    for (const spec of importsOf(readFileSync(archivo, "utf8"))) {
      if (spec.startsWith(".")) pendientes.push(join(dirname(archivo), spec));
      else paquetes.add(spec);
    }
  }
  return { archivos, paquetes };
};

/** Los módulos del fuente que hay en un archivo: esbuild deja la ruta de cada uno en un comentario. */
const modulosDe = (archivo) =>
  new Set([...readFileSync(archivo, "utf8").matchAll(/^\/\/ (src\/\S+)$/gm)].map((match) => match[1]));

const DEL_ARMADOR = /^src\/builder(\/|\.ts$)/;

/**
 * Las tres entradas sobre el tarball ya extraído:
 * - `.` es el recorrido y los resultados en React: abre con "use client" (React Server Components) y no
 *   llega a ningún módulo del armador ni a `lucide-react`: quien sólo responde no los descarga.
 * - `./builder` es el armador: abre con "use client", y comparte el recorrido con la raíz. Ningún módulo
 *   está en dos archivos: con dos copias de un contexto de React, una no ve lo que da la otra.
 * - `./logic` es lógica pura: ni ella ni ningún chunk al que llegue lleva la directiva, y no importa
 *   ningún paquete (ni `react` ni `@kapiuara/ui`): la usa un backend en Node sin instalar nada.
 */
const verificaEntradas = (dist) => {
  const problemas = [];
  if (!readFileSync(join(dist, "index.js"), "utf8").startsWith(USE_CLIENT))
    problemas.push('dist/index.js no abre con "use client"');
  const logic = alcance(join(dist, "logic.js"));
  for (const archivo of logic.archivos) {
    if (readFileSync(archivo, "utf8").includes(USE_CLIENT))
      problemas.push(`${archivo.slice(dist.length + 1)} lleva "use client" y ./logic llega a él`);
  }
  if (logic.paquetes.size > 0)
    problemas.push(`./logic importa paquetes: ${[...logic.paquetes].sort().join(", ")}`);
  const raiz = alcance(join(dist, "index.js"));
  const armador = alcance(join(dist, "builder.js"));
  if (!readFileSync(join(dist, "builder.js"), "utf8").startsWith(USE_CLIENT))
    problemas.push('dist/builder.js no abre con "use client"');
  const delArmador = (entrada) =>
    [...entrada.archivos].flatMap((archivo) => [...modulosDe(archivo)]).filter((m) => DEL_ARMADOR.test(m));
  // Si esbuild dejara de escribir esos comentarios, lo de abajo pasaría sin mirar nada.
  if (delArmador(armador).length === 0) problemas.push("no se reconocen los módulos del armador en dist");
  if (delArmador(raiz).length > 0) problemas.push(`la raíz trae el armador: ${delArmador(raiz).join(", ")}`);
  if (raiz.paquetes.has("lucide-react")) problemas.push("la raíz importa lucide-react");
  const visto = new Map();
  for (const archivo of new Set([...raiz.archivos, ...armador.archivos, ...logic.archivos]))
    for (const modulo of modulosDe(archivo)) {
      if (visto.has(modulo)) problemas.push(`${modulo} está en dos archivos de dist`);
      visto.set(modulo, archivo);
    }
  for (const paquete of ["react", "@kapiuara/ui"]) {
    if (![...raiz.paquetes].some((spec) => spec === paquete || spec.startsWith(`${paquete}/`)))
      problemas.push(`la raíz no importa ${paquete}: el recorrido no está en dist/index.js`);
  }
  return problemas;
};

const tmp = mkdtempSync(join(tmpdir(), "kapi-forms-"));
const corre = (cmd, args) =>
  execFileSync(cmd, args, { cwd: PKG, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

let fallo = false;
try {
  corre("pnpm", ["pack", "--pack-destination", tmp]);
  const tarball = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tarball) throw new Error("`pnpm pack` no dejó ningún .tgz");
  const ruta = join(tmp, tarball);

  stdout.write(corre("pnpm", ["exec", "publint", ruta, "--strict"]));
  stdout.write(corre("pnpm", ["exec", "attw", ruta, "--ignore-rules", ...REGLAS_IGNORADAS]));

  corre("tar", ["-xzf", ruta, "-C", tmp]);
  const problemas = verificaEntradas(join(tmp, "package", "dist"));
  if (problemas.length > 0) throw new Error(problemas.join("; "));
  stdout.write('Entradas: "use client" en la raíz y ./builder; la raíz sin el armador; ./logic sin React.\n');

  stdout.write(`Paquete verificado sobre el tarball (${tarball}).\n`);
} catch (error) {
  // Las dos herramientas escriben su diagnóstico en stdout y salen distinto de cero; sin esto el
  // fallo llegaría como un exit code pelado y habría que correrlas a mano para saber qué pasó.
  stderr.write(error?.stdout ?? "");
  stderr.write(error?.stderr ?? "");
  stderr.write(`\nEl paquete no pasó la verificación: ${error?.message ?? error}\n`);
  fallo = true;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// El `exit` va DESPUÉS del `finally`: `process.exit()` termina el proceso sin desenrollar la pila,
// así que un `finally` que lo siga NO corre y el temporal quedaría sin borrar justo cuando falla.
if (fallo) exit(1);
