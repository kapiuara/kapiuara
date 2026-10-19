/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// El demo vive en ./demo y se sirve/compila desde ahí (salida en dist-demo, separada de dist/ de la librería).
export default defineConfig({
  root: "demo",
  plugins: [react()],
  test: { root: "..", include: ["src/**/*.test.{ts,tsx}"] },
  build: { outDir: "../dist-demo", emptyOutDir: true }
});
