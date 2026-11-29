// Migra los call sites de Mantine / reactstrap de un front a @kapiuara/ui.
//
//   pnpm migrate-mantine <ruta> [--dry-run] [--diff] [--verbose] [--mark-class=<clase>]
//
//   <ruta>       un archivo o una carpeta (relativa a donde corriste el comando). Corre sobre código de
//                CUALQUIER repo: no necesita git ni la estructura de éste, y sólo escribe dentro de <ruta>.
//   --dry-run    no escribe nada: cuenta y reporta lo que haría.
//   --diff       muestra el diff unificado de cada archivo que cambiaría.
//   --verbose    lista cada uso sin cubrir (por defecto sólo se cuentan por componente).
//   --mark-class marca con esa clase CADA elemento convertido. Un front a medio migrar tiene
//                componentes de las dos librerías conviviendo y no se parecen píxel a píxel:
//                sin la marca, el CSS que conserva el aspecto viejo pisa también lo que ya
//                era de Kapi.
//
// Lo que no puede traducir lo reporta con archivo, línea y sugerencia, y deja ese elemento como estaba.
// Después: corre el formateador del front (los imports se reescriben en una línea) y su suite.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { cwd, env, argv, exit, stderr, stdout } from "node:process";
import { dirname, relative, resolve } from "node:path";
import { listSourceFiles, migrateMantine, unifiedDiff } from "./migrateMantine.mjs";

const args = argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const known = new Set(["--dry-run", "--diff", "--verbose"]);
const markFlag = argv.find((a) => a.startsWith("--mark-class="));
const markClass = markFlag ? markFlag.slice("--mark-class=".length) : "";
const unknown = [...flags].filter((f) => !known.has(f) && !f.startsWith("--mark-class="));
const paths = args.filter((a) => !a.startsWith("--"));
if (paths.length !== 1 || unknown.length > 0) {
  stderr.write("uso: pnpm migrate-mantine <ruta> [--dry-run] [--diff] [--verbose] [--mark-class=<clase>]\n");
  if (unknown.length > 0) stderr.write(`flags desconocidos: ${unknown.join(", ")}\n`);
  exit(2);
}
const dryRun = flags.has("--dry-run");
// `pnpm` corre el script desde la raíz del monorepo: las rutas relativas son las de quien lo invocó.
const base = env.INIT_CWD ?? cwd();
const root = resolve(base, paths[0]);

let files;
try {
  files = listSourceFiles(root);
} catch (error) {
  stderr.write(`No se pudo leer "${root}": ${error.message}\n`);
  exit(2);
}

// Rutas relativas a lo que se pidió, no a donde corre pnpm (que es la raíz de este monorepo).
const shownRoot = statSync(root).isFile() ? dirname(root) : root;
const rel = (file) => relative(shownRoot, file) || file;
const totals = { files: 0, changed: 0, converted: 0, untranslated: 0, errors: 0 };
const unsupported = new Map();
const notes = [];

for (const file of files) {
  const source = readFileSync(file, "utf8");
  const result = migrateMantine(source, { filename: file, markClass });
  totals.files += 1;
  const lines = [];
  for (const e of result.report) {
    const where = `${rel(file)}:${e.line}:${e.column}`;
    if (e.level === "unsupported") {
      const entry = unsupported.get(e.component) ?? {
        count: 0,
        files: new Set(),
        suggestion: e.suggestion,
        uses: []
      };
      entry.count += 1;
      entry.files.add(file);
      entry.uses.push(where);
      unsupported.set(e.component, entry);
    } else if (e.level === "note") notes.push(`${where}  ${e.message}`);
    else {
      if (e.level === "untranslated") totals.untranslated += e.group ? 0 : 1;
      if (e.level === "error") totals.errors += 1;
      lines.push(
        `${where}  [${e.level === "error" ? "error" : "sin traducir"}]${e.component ? ` <${e.component}>` : ""}${e.prop ? ` ${e.prop}` : ""}: ${e.message}${e.suggestion ? `\n    → ${e.suggestion}` : ""}`
      );
    }
  }
  if (lines.length > 0) stdout.write(`${lines.join("\n")}\n`);
  if (result.changed) {
    totals.changed += 1;
    totals.converted += result.converted;
    if (flags.has("--diff")) stdout.write(`${unifiedDiff(source, result.text, rel(file))}\n`);
    if (!dryRun) writeFileSync(file, result.text);
  }
}

if (notes.length > 0) stdout.write(`\nAvisos (se tradujo, pero conviene mirar):\n  ${notes.join("\n  ")}\n`);
if (unsupported.size > 0) {
  stdout.write("\nSin cubrir por este codemod (se dejaron como estaban):\n");
  for (const [name, e] of [...unsupported].sort((a, b) => b[1].count - a[1].count))
    stdout.write(`  <${name}> ×${e.count} en ${e.files.size} archivo(s) → ${e.suggestion}\n`);
  if (flags.has("--verbose"))
    for (const [name, e] of unsupported) stdout.write(`\n  <${name}>:\n    ${e.uses.join("\n    ")}\n`);
  else stdout.write("  (con --verbose, cada uso con su línea)\n");
}
stdout.write(
  `\n${dryRun ? "[dry-run] " : ""}${totals.files} archivo(s) revisados, ${totals.changed} ${dryRun ? "cambiarían" : "cambiados"}, ${totals.converted} elementos traducidos, ${totals.untranslated} props/elementos sin traducir, ${totals.errors} error(es).\n`
);
if (totals.changed > 0 && !dryRun)
  stdout.write("Siguiente: formatea el front (los imports quedan en una línea) y corre su suite.\n");
exit(totals.errors > 0 ? 1 : 0);
