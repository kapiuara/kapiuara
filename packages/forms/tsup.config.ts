import { readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "tsup";

const USE_CLIENT = '"use client";';

export default defineConfig({
  entry: ["src/index.ts", "src/builder.ts", "src/logic.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  external: ["react", "react/jsx-runtime", "react-dom", "@kapiuara/ui", "lucide-react"],
  target: "es2020",
  // La raíz trae el recorrido en React y `builder`, el armador: las dos abren con "use client" (React
  // Server Components). Lo que comparten va en chunks, así hay una sola copia de cada módulo. `logic`
  // (y los chunks a los que llega) es lógica pura: la puede importar un Server Component,
  // un worker o un script de Node, así que nunca lleva la directiva. `scripts/check-package.mjs`
  // vuelve a mirar las dos cosas sobre el tarball, y que `logic` no llegue a React por ningún camino.
  async onSuccess() {
    for (const file of ["dist/index.js", "dist/builder.js"]) {
      const code = readFileSync(file, "utf8");
      if (!code.startsWith(USE_CLIENT)) writeFileSync(file, `${USE_CLIENT}\n${code}`);
    }
    if (readFileSync("dist/logic.js", "utf8").includes(USE_CLIENT))
      throw new Error('dist/logic.js no debe llevar "use client"');
  }
});
