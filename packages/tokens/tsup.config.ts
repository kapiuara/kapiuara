import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/tokens.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
});
