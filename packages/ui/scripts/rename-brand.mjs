// Renombra un token en todo el monorepo: contenido y rutas de los archivos versionados en git.
//
//   pnpm rename-brand  <nuevo> [--dry-run]   la marca:   scope @kapiuara/*, dominio, organización, repo
//   pnpm rename-prefix <nuevo> [--dry-run]   el prefijo: componentes Kapi*, clases y tokens CSS
//                                            `kapi-*` / `--kapi-*`, claves `kapi:*`, nombres de archivo
//
// Conserva la forma de cada aparición (`kapi` → `nuevo`, `Kapi` → `Nuevo`, `KAPI` → `NUEVO`). Renombrar el
// prefijo preserva la marca, que lo contiene (ver `protectedBy` en renameBrand.mjs). Saltea binarios.
// Después: `pnpm install`, `pnpm -r format` y `pnpm check`, y revisar a mano los textos que hablan del
// nombre en sí (CLAUDE.md, MONOREPO.md, BRANDING.md, README). Ojo: el reemplazo no respeta límites de
// palabra, así que hay que buscar el nombre nuevo pegado a otras letras.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { argv, exit, stderr, stdout } from "node:process";
import { BRAND, PREFIX, isValidBrand, renameBrand, renamePath } from "./renameBrand.mjs";

const args = argv.slice(2);
const dryRun = args.includes("--dry-run");
const isPrefix = args.includes("--prefix");
const flags = ["--dry-run", "--prefix"];
const from = isPrefix ? PREFIX : BRAND;
const rest = args.filter((a) => !flags.includes(a));
if (rest.length !== 1) {
  stderr.write("uso: pnpm rename-brand <nuevo> [--dry-run]   |   pnpm rename-prefix <nuevo> [--dry-run]\n");
  exit(2);
}
const [to] = rest;
if (!isValidBrand(to) || to === from) {
  stderr.write(`"${to}" no sirve: minúsculas y dígitos, empieza con letra y distinto de "${from}".\n`);
  exit(2);
}
// La marca contiene al prefijo: un prefijo nuevo que vuelva a ser su principio reintroduce el
// solapamiento que `protectedBy` resuelve, pero al revés, y el próximo renombre se comería la marca.
const other = isPrefix ? BRAND : PREFIX;
if (to === other || other.startsWith(to)) {
  stderr.write(`"${to}" choca con el otro token ("${other}"): elegí uno que no sea su principio.\n`);
  exit(2);
}

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0")
  .filter((f) => f && existsSync(join(root, f)));

// Dos fases: primero se calcula todo (y se aborta sin tocar nada si algo no se puede renombrar), después se escribe.
const writes = [];
const moves = [];
const problems = [];
let total = 0;
for (const file of tracked) {
  const buffer = readFileSync(join(root, file));
  try {
    // Binario (PNG, fuentes…): se renombra la ruta si hace falta, nunca el contenido.
    if (!buffer.includes(0)) {
      const { text, count } = renameBrand(buffer.toString("utf8"), from, to);
      if (count > 0) {
        writes.push([file, text]);
        total += count;
      }
    }
    const next = renamePath(file, from, to);
    if (next !== file) moves.push([file, next]);
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
  }
}
if (problems.length > 0) {
  stderr.write(`No se tocó nada. Corregí estos archivos primero:\n  ${problems.join("\n  ")}\n`);
  exit(1);
}
if (!dryRun) {
  for (const [file, text] of writes) writeFileSync(join(root, file), text);
  for (const [from, next] of moves) {
    mkdirSync(dirname(join(root, next)), { recursive: true });
    renameSync(join(root, from), join(root, next));
  }
}

stdout.write(
  `${dryRun ? "[dry-run] " : ""}${from} → ${to}: ${total} reemplazos en ${writes.length} archivos, ${moves.length} archivos renombrados.\n`
);
if (!dryRun)
  stdout.write(
    "Siguiente: pnpm install && pnpm -r format && pnpm check (el largo del nombre cambia el formato); revisar los textos que hablan del nombre.\n"
  );
