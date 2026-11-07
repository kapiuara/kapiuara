// Verificación del PAQUETE, no del fuente.
//
// Por qué existe. Todo lo demás de este repo verifica `src`: los ~4100 tests, las 256 baselines
// visuales y el gate de accesibilidad corren contra el código, y el demo importa la librería por
// un alias de Vite (`resolve.alias` en `vite.demo.config.ts`), así que NADA renderiza ni resuelve
// el artefacto que el consumidor instala. Esa costura ya sacó sangre: la auditoría de adopción
// encontró dos bloqueantes —el paquete no cargaba en Node y sus tipos no resolvían con
// `node16`/`nodenext`— que 256 capturas y 4100 tests no vieron, porque por construcción no podían.
//
// `check-node-import.mjs` tapó la mitad (Node puede importar `dist/index.js`). Esto tapa la otra:
// que el `exports` sea correcto y que los tipos resuelvan en los cuatro modos de resolución.
//
// Corre sobre el TARBALL, no sobre el directorio: `files` y `.npmignore` deciden qué viaja de
// verdad, y un archivo que existe en `dist` pero no entra al tarball es invisible desde acá si se
// mira la carpeta.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exit, stderr, stdout } from "node:process";

const PKG = join(import.meta.dirname, "..");

/**
 * Entradas que attw no puede juzgar: son hojas de estilo, y attw resuelve DECLARACIONES DE TIPOS.
 * Un `.css` no tiene tipos ni puede tenerlos, así que reporta `NoResolution` para las tres.
 *
 * Se excluyen por entrada y no con `--ignore-rules no-resolution`, que es la tentación obvia: esa
 * regla apagada en bloque también taparía un fallo de resolución en la entrada principal, que es
 * exactamente el bloqueante que este script vino a cazar.
 */
const ENTRADAS_CSS = ["styles.css", "styles.layered.css", "base.css"];

/**
 * `cjs-resolves-to-esm` está apagada a propósito: el paquete es ESM puro (`"type": "module"` y un
 * `exports` con `import` y sin `require`), así que un consumidor CommonJS necesita `import()`
 * dinámico y eso es la decisión, no un defecto. Si algún día se agrega una salida CJS, esta línea
 * se borra y la regla vuelve a tener sentido.
 */
const REGLAS_IGNORADAS = ["cjs-resolves-to-esm"];

if (!existsSync(join(PKG, "dist"))) {
  stderr.write("No hay dist/: corré `pnpm build` antes que esto.\n");
  exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "kapi-pkg-"));
let fallo = false;
const corre = (cmd, args) =>
  execFileSync(cmd, args, { cwd: PKG, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

try {
  corre("pnpm", ["pack", "--pack-destination", tmp]);
  const tarball = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tarball) throw new Error("`pnpm pack` no dejó ningún .tgz");
  const ruta = join(tmp, tarball);

  stdout.write(corre("pnpm", ["exec", "publint", ruta, "--strict"]));
  stdout.write(
    corre("pnpm", [
      "exec",
      "attw",
      ruta,
      "--ignore-rules",
      ...REGLAS_IGNORADAS,
      "--exclude-entrypoints",
      ...ENTRADAS_CSS
    ])
  );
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

// El `exit` va DESPUÉS del `finally`, no adentro del `catch`: `process.exit()` termina el proceso
// de inmediato, sin desenrollar la pila, así que un `finally` que lo siga NO corre. Con el `exit`
// adentro, el temporal quedaba sin borrar exactamente cuando el script falla, que es cuando más
// se lo corre. Verificado a mano, no leído.
if (fallo) exit(1);
