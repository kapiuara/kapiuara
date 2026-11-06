// Post-build de las declaraciones (después de `tsc -p tsconfig.build.json`): cada `.d.ts` de dist queda
// sin imports de CSS y con extensión en sus especificadores relativos, para que el paquete resuelva
// también con `moduleResolution: node16`/`nodenext` (ver dtsSpecifiers.mjs). Falla si queda alguno.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { exit, stderr, stdout } from "node:process";
import { extensionlessSpecifiers, withJsExtensions, withoutCssImports } from "./dtsSpecifiers.mjs";

const dist = join(import.meta.dirname, "../dist");
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".d.ts") ? [join(dir, e.name)] : []
  );

const problems = [];
const files = walk(dist);
for (const file of files) {
  const dir = dirname(file);
  const resolve = (specifier) => {
    const target = join(dir, specifier);
    if (existsSync(`${target}.d.ts`)) return `${specifier}.js`;
    if (existsSync(join(target, "index.d.ts"))) return `${specifier.replace(/\/$/, "")}/index.js`;
    return null;
  };
  const source = readFileSync(file, "utf8");
  const code = withJsExtensions(withoutCssImports(source), resolve);
  if (code !== source) writeFileSync(file, code);
  for (const specifier of extensionlessSpecifiers(code))
    problems.push(`${relative(dist, file)}: "${specifier}" no resuelve a un .d.ts`);
}
if (problems.length) {
  stderr.write(`Declaraciones con especificadores sin extensión:\n  ${problems.join("\n  ")}\n`);
  exit(1);
}
stdout.write(`Declaraciones verificadas (${files.length} .d.ts con extensión en sus relativos, sin CSS).\n`);
