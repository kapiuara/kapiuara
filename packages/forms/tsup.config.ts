import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const USE_CLIENT = '"use client";';

export default defineConfig({
  entry: ["src/index.ts", "src/logic.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  external: ["react", "react/jsx-runtime", "react-dom", "@kapiuara/ui"],
  target: "es2020",
  // `logic` es lógica pura: la puede importar un Server Component, un worker o un script de Node,
  // así que nunca lleva "use client". Cuando la raíz traiga el recorrido en React, la directiva se
  // agrega sólo a `dist/index.js`, como hace `@kapiuara/access`.
  async onSuccess() {
    if (readFileSync("dist/logic.js", "utf8").includes(USE_CLIENT))
      throw new Error('dist/logic.js no debe llevar "use client"');
  }
});
