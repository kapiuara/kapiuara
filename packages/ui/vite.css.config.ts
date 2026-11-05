import { defineConfig } from "vite";
import { cssEntryName } from "./scripts/cssModules.mjs";
import { SRC, collectSrcCss } from "./scripts/srcCss.mjs";

// Build del CSS POR COMPONENTE (opt-in, ver scripts/cssModules.mjs): una hoja por cada CSS que
// importa un módulo de src, en dist/css/<misma ruta>.css, con el mismo pipeline que dist/kapi.css
// (el @import de tokens se inlinea, minificado, mismos targets). `styles/index.css` es la base.
// Corre después del build de JS; no vacía dist.
const { files } = collectSrcCss();

export default defineConfig({
  build: {
    outDir: "dist/css",
    emptyOutDir: false,
    cssCodeSplit: true,
    rolldownOptions: {
      input: Object.fromEntries([...files].map((p) => [cssEntryName(p), `${SRC}/${p}`])),
      output: { assetFileNames: "[name][extname]" }
    }
  }
});
