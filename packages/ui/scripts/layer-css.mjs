// Writes the opt-in layered CSS entry: dist/suave.layered.css = the built suave.css wrapped in
// `@layer capy { … }`. `@charset` and `@import` must stay at the top level (they are invalid
// inside a block), so any leading ones are hoisted above the layer. Runs after `vite build`.
import { readFileSync, writeFileSync } from "node:fs";
import { URL } from "node:url";

const dist = new URL("../dist/", import.meta.url);
const source = new URL("suave.css", dist);
const target = new URL("suave.layered.css", dist);

const css = readFileSync(source, "utf8");

// Leading statements only: CSS allows `@charset`/`@import` solely before any other rule.
const leading = /^\s*(@charset\s[^;]*;|@import\s(?:url\([^)]*\)|"[^"]*"|'[^']*'|[^;])*;)/;
const hoisted = [];
let rest = css;
for (let match = leading.exec(rest); match; match = leading.exec(rest)) {
  hoisted.push(match[1]);
  rest = rest.slice(match[0].length);
}

const head = hoisted.length > 0 ? `${hoisted.join("\n")}\n` : "";
writeFileSync(target, `${head}@layer capy {\n${rest.trim()}\n}\n`);
