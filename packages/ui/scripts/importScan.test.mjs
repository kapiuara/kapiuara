import { describe, expect, it } from "vitest";
import { idsImportados, sinComentarios } from "./importScan.mjs";

describe("idsImportados", () => {
  it("ve las tres formas: `from`, import de efecto e `import()` dinámico", () => {
    expect(idsImportados('import { a } from "./x";')).toEqual(["./x"]);
    expect(idsImportados('import "./efecto";')).toEqual(["./efecto"]);
    expect(idsImportados('const m = await import("react");')).toEqual(["react"]);
    expect(idsImportados('export { a } from "./y";')).toEqual(["./y"]);
  });

  it("IGNORA lo que está comentado", () => {
    /* Sin esto, un import comentado hace fallar el gate: un falso ROJO que manda a buscar un
       import que no existe. Menos grave que un falso verde, igual de confuso. */
    expect(idsImportados('// import "react";\nexport const a = 1;')).toEqual([]);
    expect(idsImportados('/* import "react"; */\nexport const a = 1;')).toEqual([]);
    expect(idsImportados('/** Ejemplo: `import "react"` */\nimport "./real";')).toEqual(["./real"]);
  });

  it("no confunde el `//` de una URL con un comentario", () => {
    // `https://…` lleva dos barras y no abre un comentario.
    expect(idsImportados('// ver https://ejemplo.com/x\nimport "./real";')).toEqual(["./real"]);
    expect(sinComentarios('const u = "https://x";').includes("https://x")).toBe(true);
  });
});
