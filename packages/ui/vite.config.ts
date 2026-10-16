import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Build de la LIBRERÍA (`pnpm build`). Salida: dist/suave.js + dist/suave.css
// (+ dist/types vía tsc). El demo tiene su propia config: vite.demo.config.ts.
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "suave.js",
      cssFileName: "suave"
    },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime", "lucide-react"]
    }
  }
});
