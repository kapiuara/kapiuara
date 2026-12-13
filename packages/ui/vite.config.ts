import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { USE_CLIENT, needsUseClient } from "./scripts/useClient.mjs";

// Build de la LIBRERÍA (`pnpm build`). Salida por módulo (preserveModules):
// dist/index.js + un .js por archivo de src (mismo árbol) + dist/kapi.css único
// (+ .d.ts al lado de cada .js vía tsc). Un módulo por archivo permite que el
// bundler del consumidor descarte lo que no importa (tree-shaking real).
// El demo tiene su propia config: vite.demo.config.ts.
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      // Tres entradas: el barrel de siempre, `@kapiuara/ui/logic` (la parte que no necesita React;
      // `src/logic.ts` se GENERA con `node scripts/gen-logic-entry.mjs` y lo verifica su test) y
      // `@kapiuara/ui/vite` (el plugin que pinta el tema antes de montar; sin React ni `vite`).
      entry: ["src/index.ts", "src/logic.ts", "src/vite.ts"],
      formats: ["es"],
      cssFileName: "kapi"
    },
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^lucide-react($|\/)/],
      output: {
        preserveModules: true,
        // "use client" (React Server Components) en cada módulo que importa react; la lógica
        // pura y el barrel quedan sin directiva. Lo verifica scripts/check-use-client.mjs.
        banner: (chunk) => (needsUseClient(chunk.imports) ? USE_CLIENT : ""),
        preserveModulesRoot: "src",
        // Ruta derivada del archivo fuente: evita que el nombre choque con el
        // .css homónimo (que se extrae a kapi.css) y salga "KapiSelect2.js".
        entryFileNames: (chunk) => {
          const id = chunk.facadeModuleId?.replace(/\\/g, "/") ?? "";
          const rel = id
            .split("/src/")
            .pop()
            ?.replace(/\.[cm]?[jt]sx?$/, "");
          return rel && id.includes("/src/") ? `${rel}.js` : "[name].js";
        }
      }
    }
  }
});
