import { describe, expect, it } from "vitest";
import {
  BASE_CSS,
  cssEntryName,
  cssImportsOf,
  cssPathFrom,
  missingCssPieces,
  withCssImports
} from "./cssModules.mjs";

describe("cssImportsOf", () => {
  it("lista los imports de CSS relativos del módulo, en orden", () => {
    const src = 'import { x } from "./a";\nimport "./KapiSelect.css";\nimport "../layout/KapiCard.css"\n';
    expect(cssImportsOf(src)).toEqual(["./KapiSelect.css", "../layout/KapiCard.css"]);
  });
  it("ignora los imports que no son CSS ni relativos y los que están dentro de un comentario", () => {
    expect(
      cssImportsOf('import "lucide-react";\nimport "@kapiuara/tokens/tokens.css";\n// import "./x.css"')
    ).toEqual([]);
  });
});

describe("cssPathFrom / cssEntryName", () => {
  it("resuelve la ruta del CSS relativa a src y su nombre de entrada", () => {
    expect(cssPathFrom("components/inputs/KapiSelect.tsx", "./KapiSelect.css")).toBe(
      "components/inputs/KapiSelect.css"
    );
    expect(cssPathFrom("components/data/KapiTable.tsx", "../inputs/KapiSelect.css")).toBe(
      "components/inputs/KapiSelect.css"
    );
    expect(cssPathFrom("index.ts", "./styles/index.css")).toBe("styles/index.css");
    expect(cssEntryName("components/inputs/KapiSelect.css")).toBe("components/inputs/KapiSelect");
    expect(cssEntryName(BASE_CSS)).toBe("base");
  });
});

describe("withCssImports", () => {
  it('agrega el import después de "use client", que sigue siendo la primera sentencia', () => {
    const code = '"use client";\nimport { jsx } from "react/jsx-runtime";\n';
    expect(withCssImports(code, ["components/inputs/KapiSelect.css"])).toBe(
      '"use client";\nimport "#kapi-css/components/inputs/KapiSelect.css";\nimport { jsx } from "react/jsx-runtime";\n'
    );
  });
  it("sin directiva va al tope, después de los comentarios iniciales", () => {
    expect(withCssImports("/* x */\nexport const a = 1;\n", ["styles/index.css"])).toBe(
      '/* x */\nimport "#kapi-css/styles/index.css";\nexport const a = 1;\n'
    );
    expect(withCssImports("export const a = 1;\n", ["a.css"])).toBe(
      'import "#kapi-css/a.css";\nexport const a = 1;\n'
    );
  });
  it("es idempotente y sin CSS no cambia nada", () => {
    const once = withCssImports('"use client";\nexport {};\n', ["a.css", "b.css"]);
    expect(withCssImports(once, ["a.css", "b.css"])).toBe(once);
    expect(withCssImports("export {};\n", [])).toBe("export {};\n");
  });
});

describe("missingCssPieces", () => {
  it("avisa del import que falta y del CSS que no se emitió", () => {
    const modules = {
      "components/inputs/KapiSelect.js": {
        code: 'import "#kapi-css/components/inputs/KapiSelect.css";',
        css: ["components/inputs/KapiSelect.css"]
      },
      "components/data/KapiTable.js": { code: "", css: ["components/data/KapiTable.css"] }
    };
    expect(missingCssPieces(modules, new Set(["components/data/KapiTable.css"]))).toEqual([
      "components/inputs/KapiSelect.js: no se emitió dist/css/components/inputs/KapiSelect.css",
      "components/data/KapiTable.js: falta el import de components/data/KapiTable.css"
    ]);
    expect(missingCssPieces({}, new Set())).toEqual([]);
  });
});
