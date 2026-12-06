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

/*
 * La paleta de resaltado de sintaxis. Tres consumidores reales inventaron tokens que no existían
 * (`--kapi-success-fg` como color de un string) porque no había una familia para esto. Cada color
 * tiene que leerse sobre el fondo del bloque de código (`--kapi-code-bg`, la superficie) y sobre la
 * tarjeta, en los dos temas: el código va en letra chica, así que el piso es AA de texto normal.
 */
const CODE_ROLES = [
  "keyword",
  "string",
  "number",
  "comment",
  "function",
  "type",
  "property",
  "punctuation",
  "variable"
];

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("paleta de código (`--kapi-code-*`)", () => {
  const tema = { claro: tokens, oscuro: { ...tokens, ...tokensDark } } as const;
  const valor = (t: Record<string, string>, name: string): string => t[name] ?? "";

  it("el fondo del bloque es la superficie, así que sigue al tema sin override propio", () => {
    expect(tokens["--kapi-code-bg" as KapiTokenName]).toBe("var(--kapi-surface)");
  });

  for (const role of CODE_ROLES) {
    it(`${role}: existe en los dos temas y pasa AA sobre el fondo del código y la tarjeta`, () => {
      const name = `--kapi-code-${role}`;
      expect(Object.keys(tokensDark), `${name} sin override oscuro`).toContain(name);
      for (const [nombre, t] of Object.entries(tema)) {
        const color = valor(t, name);
        expect(color, `${name} (${nombre})`).toMatch(/^#[0-9a-f]{6}$/i);
        for (const fondo of ["--kapi-surface", "--kapi-card"]) {
          expect(
            contrast(color, valor(t, fondo)),
            `${name} sobre ${fondo} (${nombre})`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
