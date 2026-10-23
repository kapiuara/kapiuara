// Writes the opt-in layered CSS entry: dist/kapi.layered.css = the built kapi.css wrapped in
// `@layer kapi { … }` (see layerCss.mjs). Runs after `vite build`.
import { readFileSync, writeFileSync } from "node:fs";
import { URL } from "node:url";
import { layerCss } from "./layerCss.mjs";

const dist = new URL("../dist/", import.meta.url);
writeFileSync(new URL("kapi.layered.css", dist), layerCss(readFileSync(new URL("kapi.css", dist), "utf8")));
