// Migra los call sites de @kapiuara/ui de una versión vieja a la actual.
//
//   pnpm migrate-kapi <ruta> [--dry-run] [--diff]
//
//   <ruta>     un archivo o una carpeta (relativa a donde corriste el comando). Corre sobre
//              CUALQUIER repo: no necesita git ni la estructura de éste, y sólo escribe adentro.
//   --dry-run  no escribe nada: cuenta y reporta lo que haría.
//   --diff     muestra el diff unificado de cada archivo que cambiaría.
//
// La librería no mantiene compatibilidad entre versiones ni deja alias: cuando una prop cambia de
// nombre, el nombre viejo deja de existir. En TypeScript eso lo frena el typecheck; en JavaScript
// no lo frena nada y el componente cae a su aspecto por defecto sin decir una palabra.
//
// Lo ambiguo NO se toca: se reporta con archivo, línea y qué decidir.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { cwd, env, argv, exit, stderr, stdout } from "node:process";
import { dirname, relative, resolve } from "node:path";
import { listSourceFiles, migrateKapi, unifiedDiff } from "./migrateKapi.mjs";

const args = argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const known = new Set(["--dry-run", "--diff"]);
const unknown = [...flags].filter((f) => !known.has(f));
const paths = args.filter((a) => !a.startsWith("--"));

if (paths.length !== 1 || unknown.length > 0) {
  stderr.write("uso: pnpm migrate-kapi <ruta> [--dry-run] [--diff]\n");
  if (unknown.length > 0) stderr.write(`flags desconocidos: ${unknown.join(", ")}\n`);
  exit(2);
}

const dryRun = flags.has("--dry-run");
const mostrarDiff = flags.has("--diff");
const base = env.INIT_CWD ?? cwd();
const root = resolve(base, paths[0]);

try {
  statSync(root);
} catch {
  stderr.write(`no existe: ${paths[0]}\n`);
  exit(2);
}

const raizMostrada = statSync(root).isFile() ? dirname(root) : root;
const rel = (file) => relative(raizMostrada, file) || file;

const total = { archivos: 0, cambiados: 0, cambios: 0, pendientes: 0, errores: 0 };
const pendientes = [];

for (const file of listSourceFiles(root)) {
  total.archivos += 1;
  let resultado;
  try {
    resultado = migrateKapi(readFileSync(file, "utf8"), { filename: file });
  } catch (error) {
    total.errores += 1;
    stderr.write(`${rel(file)}: no se pudo leer o parsear — ${String(error)}\n`);
    continue;
  }
  total.cambios += resultado.cambios.length;
  for (const p of resultado.pendientes) pendientes.push({ file, ...p });
  total.pendientes += resultado.pendientes.length;
  if (!resultado.changed) continue;
  total.cambiados += 1;
  if (mostrarDiff) {
    stdout.write(unifiedDiff(readFileSync(file, "utf8"), resultado.text, rel(file)));
  }
  for (const c of resultado.cambios) {
    stdout.write(`  ${rel(file)}:${c.linea}  ${c.descripcion}\n`);
  }
  if (!dryRun) writeFileSync(file, resultado.text);
}

if (pendientes.length > 0) {
  stdout.write("\nPara mirar a mano:\n");
  for (const p of pendientes) {
    stdout.write(`  ${rel(p.file)}:${p.linea}  ${p.que}\n`);
    stdout.write(`      ${p.motivo}\n`);
    stdout.write(`      ${p.consejo}\n`);
  }
}

stdout.write(
  `\n${total.archivos} archivo(s) revisados, ${total.cambiados} cambiado(s), ` +
    `${total.cambios} renombre(s) aplicado(s), ${total.pendientes} para mirar a mano, ` +
    `${total.errores} error(es).\n`
);
if (dryRun) stdout.write("(--dry-run: no se escribió nada)\n");

exit(total.errores > 0 ? 1 : 0);
