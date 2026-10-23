import { describe, expect, it } from "vitest";
import { USE_CLIENT, missingUseClient, needsUseClient } from "./useClient.mjs";

describe("needsUseClient", () => {
  it("marca los módulos que importan react (componentes y hooks)", () => {
    expect(needsUseClient(["react/jsx-runtime", "./KapiuaraButton.css"])).toBe(true);
    expect(needsUseClient(["react"])).toBe(true);
    expect(needsUseClient(["react-dom"])).toBe(true);
  });
  it("deja sin directiva la lógica pura y el barrel (así siguen usables desde un Server Component)", () => {
    expect(needsUseClient(["./selectLogic.js"])).toBe(false);
    expect(needsUseClient([])).toBe(false);
    expect(needsUseClient(["lucide-react"])).toBe(false);
  });
});

describe("missingUseClient", () => {
  it("lista los archivos que importan react sin la directiva al tope", () => {
    const files = {
      "a.js": `${USE_CLIENT}\nimport { jsx } from "react/jsx-runtime";`,
      "b.js": `/* empty css */\nimport { useState } from "react";`,
      "c.js": `export const x = 1;`
    };
    expect(missingUseClient(files)).toEqual(["b.js"]);
  });
  it("detecta imports minificados (sin espacios)", () => {
    expect(missingUseClient({ "a.js": 'import{useState as e}from"react";' })).toEqual(["a.js"]);
  });
  it("acepta comentarios antes de la directiva", () => {
    expect(missingUseClient({ "a.js": `/* empty css */\n${USE_CLIENT}\nimport "react";` })).toEqual([]);
  });
});
