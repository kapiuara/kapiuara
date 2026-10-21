import { readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "tsup";

const USE_CLIENT = '"use client";';

export default defineConfig({
  entry: ["src/index.ts", "src/core.ts", "src/nav.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  external: ["react", "react/jsx-runtime"],
  target: "es2020",
  // La raíz incluye el contexto de React y `<Can>`: abre con "use client" (React Server
  // Components). `core` y `nav` (y los chunks compartidos) quedan sin directiva: son lógica pura.
  async onSuccess() {
    const file = "dist/index.js";
    const code = readFileSync(file, "utf8");
    if (!code.startsWith(USE_CLIENT)) writeFileSync(file, `${USE_CLIENT}\n${code}`);
    for (const pure of ["dist/core.js", "dist/nav.js"]) {
      if (readFileSync(pure, "utf8").includes(USE_CLIENT))
        throw new Error(`${pure} no debe llevar "use client"`);
    }
  }
});
