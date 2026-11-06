import { describe, expect, it } from "vitest";
import { extensionlessSpecifiers, withJsExtensions, withoutCssImports } from "./dtsSpecifiers.mjs";

const resolve = (specifier) =>
  ({
    "./components/inputs": "./components/inputs/index.js",
    "./KapiSelect": "./KapiSelect.js",
    "..": "../index.js"
  })[specifier] ?? null;

describe("withoutCssImports", () => {
  it("quita los imports de CSS y deja el resto igual", () => {
    const code =
      'import "./styles/index.css";\nimport { Ref } from "react";\n  import \'./KapiSelect.css\'\nexport {};\n';
    expect(withoutCssImports(code)).toBe('import { Ref } from "react";\nexport {};\n');
  });
});

describe("withJsExtensions", () => {
  it("agrega la extensión a re-exports, imports, imports de tipo en línea e imports sueltos", () => {
    const code = [
      'export * from "./components/inputs";',
      'import { type KapiSelectProps } from "./KapiSelect";',
      "export type X = import('./KapiSelect').KapiSelectProps;",
      'import "./KapiSelect";',
      'export { a } from "..";'
    ].join("\n");
    expect(withJsExtensions(code, resolve)).toBe(
      [
        'export * from "./components/inputs/index.js";',
        'import { type KapiSelectProps } from "./KapiSelect.js";',
        "export type X = import('./KapiSelect.js').KapiSelectProps;",
        'import "./KapiSelect.js";',
        'export { a } from "../index.js";'
      ].join("\n")
    );
  });

  it("no toca paquetes, especificadores con extensión ni lo que no se pudo resolver", () => {
    const code = 'import { Ref } from "react";\nexport * from "./a.js";\nexport * from "./missing";\n';
    expect(withJsExtensions(code, resolve)).toBe(code);
    expect(extensionlessSpecifiers(code)).toEqual(["./missing"]);
  });

  it("es idempotente", () => {
    const once = withJsExtensions('export * from "./KapiSelect";', resolve);
    expect(withJsExtensions(once, resolve)).toBe(once);
    expect(extensionlessSpecifiers(once)).toEqual([]);
  });
});
