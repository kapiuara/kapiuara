import { describe, expect, it } from "vitest";

import { tokens, tokensDark, type KapiTokenName } from "./tokens";

// El gate de deriva (scripts/tokensSync.test.mjs) compara texto. Esto es lo otro que hace falta:
// importar la superficie pública como la importa un consumidor y verificar que sirve.
// Sin módulos de node: `src/` entra en el typecheck y este paquete no trae `@types/node`.
// Lo que necesita leer archivos (el conteo del README) vive en scripts/tokensSync.test.mjs.

describe("superficie pública de @kapiuara/tokens", () => {
  it("expone los valores del tema claro indexados por el nombre del custom property", () => {
    const primary: string = tokens["--kapi-primary"];
    expect(primary).toMatch(/^#[0-9a-f]{6}$/i);
    // El tipo existe y acepta un nombre real: si se cayera del módulo, esto no compila.
    // Se verifica la forma, no el valor: un alto de control nuevo no debería romper este test.
    const name: KapiTokenName = "--kapi-ctl-h";
    expect(tokens[name]).toMatch(/^\d+(\.\d+)?px$/);
  });

  it("nombra todas sus claves con el prefijo --kapi-", () => {
    for (const key of Object.keys(tokens)) expect(key).toMatch(/^--kapi-[a-z0-9-]+$/);
  });

  it("no tiene ningún valor vacío", () => {
    for (const [key, value] of Object.entries(tokens)) expect(value.trim(), key).not.toBe("");
  });

  it("el tema oscuro sólo pisa tokens que el claro define", () => {
    for (const key of Object.keys(tokensDark)) expect(Object.keys(tokens)).toContain(key);
  });
});
