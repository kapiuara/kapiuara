import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { propsDocPlugin } from "./scripts/vitePropsDoc.mjs";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// App de demo / playground (`pnpm dev`, `pnpm build:demo`). Importa la librería
// desde el código fuente vía el alias "@kapiuara/ui" (sin pasar por dist).
export default defineConfig({
  root: "demo",
  base: "./",
  // Puerto fijo: con strictPort un segundo `pnpm dev` falla en vez de caer a otro
  // puerto en silencio (eso dejaba dos servers con el HMR pisado).
  server: { port: 5174, strictPort: true },
  // `virtual:kapi-props-doc`: props reference generated from the TS source (view "Referencia de props").
  plugins: [
    react(),
    propsDocPlugin({
      entry: local("./src/index.ts"),
      tsconfig: local("./tsconfig.json"),
      root: local("./src/")
    })
  ],
  resolve: {
    alias: { "@kapiuara/ui": local("./src/index.ts") }
  },
  // Las vistas se cargan diferidas (JS por vista), pero el CSS va en UN archivo: partido, el CSS de cada
  // chunk se inyecta al cargarlo, DESPUÉS de demo.css, y las reglas de igual especificidad cambian de
  // ganador (se vio en la regresión visual: calendario, chat, portal). Ver «Rendimiento» en el README.
  build: {
    outDir: "../dist-demo",
    emptyOutDir: true,
    cssCodeSplit: false,
    rolldownOptions: {
      // La librería entera queda en el chunk principal, en el orden del barrel: así su CSS mantiene el
      // orden de siempre aunque las vistas se carguen diferidas.
      output: { advancedChunks: { groups: [{ name: "kapi", test: /packages[\\/]ui[\\/]src[\\/]/ }] } }
    }
  }
});
