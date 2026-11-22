// Verificación del PAQUETE, no del fuente. Hermano de los de `@kapiuara/ui` y `@kapiuara/access`.
//
// Por qué llega último. `tokens` fue el único paquete publicable sin esta verificación: sus tests
// miran los valores y el CSS generado, pero nadie miraba el artefacto que el consumidor instala.
// La asimetría no tenía motivo, sólo antigüedad, y se notó preparando la 0.3.0 —la primera con un
// cambio que ROMPE (`--kapi-font` pasó de Nunito a Roboto)—, que es el peor momento para publicar
// a ciegas.
//
// Corre sobre el TARBALL y no sobre el directorio: `files` decide qué viaja, y un archivo que
// existe pero no entra al tarball es invisible si se mira la carpeta. Acá eso importa más que en
// los otros dos, porque `tokens.css` NO está en `dist/`: viaja desde la raíz del paquete por una
// entrada propia de `files`, y es el archivo que más consumidores importan.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exit, stderr, stdout } from "node:process";

const PKG = join(import.meta.dirname, "..");

/**
 * `cjs-resolves-to-esm` apagada a propósito: el paquete es ESM puro (`"type": "module"` y un
 * `exports` con `import` y sin `require`), así que un consumidor CommonJS necesita `import()`
 * dinámico y eso es la decisión, no un defecto.
 */
const REGLAS_IGNORADAS = ["cjs-resolves-to-esm"];

/**
 * `tokens.css` es una hoja de estilos y attw resuelve DECLARACIONES DE TIPOS: pedirle que la
 * juzgue da un falso rojo. Que el archivo exista y viaje lo verifica el chequeo de abajo, que para
 * eso mira el contenido del tarball.
 */
const ENTRADAS_CSS = ["tokens.css"];

if (!existsSync(join(PKG, "dist"))) {
  stderr.write("No hay dist/: corré `pnpm build` antes que esto.\n");
  exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "kapi-tokens-"));
const corre = (cmd, args) =>
  execFileSync(cmd, args, { cwd: PKG, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

let fallo = false;
try {
  corre("pnpm", ["pack", "--pack-destination", tmp]);
  const tarball = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tarball) throw new Error("`pnpm pack` no dejó ningún .tgz");
  const ruta = join(tmp, tarball);

  // Lo que `files` promete tiene que estar DENTRO del tarball. `tokens.css` entra por su propia
  // línea de `files` y no por `dist`, así que un día que alguien reordene ese array lo deja afuera
  // sin que falle nada más: el paquete publica sin el archivo que la mitad de los consumidores usa.
  const contenido = corre("tar", ["-tzf", ruta]);
  const faltan = ["package/tokens.css", "package/dist/tokens.js", "package/dist/tokens.d.ts"].filter(
    (f) => !contenido.includes(f)
  );
  if (faltan.length > 0) throw new Error(`el tarball no trae: ${faltan.join(", ")}`);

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
  // Las herramientas escriben su diagnóstico en stdout y salen distinto de cero; sin esto el fallo
  // llegaría como un exit code pelado y habría que correrlas a mano para saber qué pasó.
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
