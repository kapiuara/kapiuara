import { defineConfig } from "tsup";

const base = {
  format: ["esm"] as const,
  dts: true,
  external: ["react", "react/jsx-runtime"],
  target: "es2022"
};

// `core` y `nav` son lógica pura (usables desde un Server Component); la raíz incluye el contexto
// de React y `<Can>`, así que abre con "use client".
export default defineConfig([
  { ...base, entry: ["src/core.ts", "src/nav.ts"] },
  { ...base, entry: ["src/index.ts"], banner: { js: '"use client";' } }
]);
