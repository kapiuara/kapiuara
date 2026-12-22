import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// El demo vive en ./demo y se sirve y compila desde ahí (salida en dist-demo, separada del dist/ del
// paquete). Importa el paquete por su nombre, que acá resuelve al fuente: así se ve lo que hay en
// `src` sin compilar antes. Los tests no pasan por este archivo: usan `vitest.config.ts`.
export default defineConfig({
  root: "demo",
  plugins: [react()],
  resolve: {
    alias: { "@kapiuara/forms": fileURLToPath(new URL("./src/index.ts", import.meta.url)) }
  },
  // Puerto fijo: con `strictPort`, un segundo `pnpm dev` falla en vez de abrir otro puerto.
  server: { port: 5176, strictPort: true },
  build: { outDir: "../dist-demo", emptyOutDir: true }
});
