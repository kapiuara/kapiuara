// Post-build de las declaraciones (después de `tsc -p tsconfig.build.json`): cada `.d.ts` de dist queda
// sin imports de CSS y con extensión en sus especificadores relativos, para que el paquete resuelva
// también con `moduleResolution: node16`/`nodenext` (ver dtsSpecifiers.mjs). Falla si queda alguno,
// o si un `.d.ts` importa un paquete que no es dependencia ni peer (a la app no le resolvería).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { exit, stderr, stdout } from "node:process";
import {
  extensionlessSpecifiers,
  packageSpecifiers,
  withJsExtensions,
  withoutCssImports
} from "./dtsSpecifiers.mjs";

const dist = join(import.meta.dirname, "../dist");
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".d.ts") ? [join(dir, e.name)] : []
  );

const pkg = JSON.parse(readFileSync(join(import.meta.dirname, "../package.json"), "utf8"));
const installable = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {})
]);

const problems = [];
const foreign = [];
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
  for (const name of packageSpecifiers(code))
    if (!installable.has(name)) foreign.push(`${relative(dist, file)}: importa "${name}"`);
}
if (problems.length) {
  stderr.write(`Declaraciones con especificadores sin extensión:\n  ${problems.join("\n  ")}\n`);
  exit(1);
}
if (foreign.length) {
  stderr.write(
    `Declaraciones que importan un paquete que no es dependencia ni peer:\n  ${foreign.join("\n  ")}\n`
  );
  exit(1);
}
stdout.write(
  `Declaraciones verificadas (${files.length} .d.ts con extensión en sus relativos, sin CSS ni paquetes ajenos).\n`
);
