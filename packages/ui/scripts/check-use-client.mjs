// Verificación post-build: todo módulo de dist que importa react abre con "use client".
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { exit, stderr, stdout } from "node:process";
import { missingUseClient } from "./useClient.mjs";

const dist = join(import.meta.dirname, "../dist");
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".js") ? [join(dir, e.name)] : []
  );
const files = Object.fromEntries(walk(dist).map((f) => [relative(dist, f), readFileSync(f, "utf8")]));
const missing = missingUseClient(files);
if (missing.length) {
  stderr.write(`Faltan "use client" en ${missing.length} módulos de dist:\n  ${missing.join("\n  ")}\n`);
  exit(1);
}
stdout.write(`"use client" verificado en dist (${Object.keys(files).length} módulos).\n`);
