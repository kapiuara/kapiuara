// Writes the opt-in layered CSS entry: dist/kapiuara.layered.css = the built kapiuara.css wrapped in
// `@layer kapiuara { … }` (see layerCss.mjs). Runs after `vite build`.
import { readFileSync, writeFileSync } from "node:fs";
import { URL } from "node:url";
import { layerCss } from "./layerCss.mjs";

const dist = new URL("../dist/", import.meta.url);
writeFileSync(new URL("kapiuara.layered.css", dist), layerCss(readFileSync(new URL("kapiuara.css", dist), "utf8")));
