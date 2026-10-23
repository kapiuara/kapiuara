import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND, brandForms, isValidBrand, offCasings, renameBrand, renamePath } from "./renameBrand.mjs";

describe("renameBrand", () => {
  it("conserva la forma de cada aparición", () => {
    const { lower, pascal, upper } = brandForms(BRAND);
    const source = `import { ${pascal}Button } from "@${lower}/ui"; .${lower}-suave{--${lower}-primary:red} ${upper}_LIMIT`;
    const { text, count } = renameBrand(source, BRAND, "zorro");
    expect(text).toBe(
      `import { ZorroButton } from "@zorro/ui"; .zorro-suave{--zorro-primary:red} ZORRO_LIMIT`
    );
    expect(count).toBe(5);
  });

  it("no toca los nombres de terceros que contienen la marca", () => {
    expect(renameBrand("choca con Capy.ai y HappyCapy", BRAND, "zorro").text).toBe(
      "choca con Capy.ai y HappyCapy"
    );
  });

  it("lanza ante otra capitalización en vez de adivinar", () => {
    const odd = BRAND.charAt(0) + BRAND.slice(1).toUpperCase();
    expect(() => renameBrand(`x ${odd} y`, BRAND, "zorro")).toThrow(odd);
  });

  it("ida y vuelta deja el texto igual", () => {
    const { lower, pascal } = brandForms(BRAND);
    const source = `${pascal}Select ${lower}sel ${lower}:theme`;
    const there = renameBrand(source, BRAND, "zorro").text;
    expect(renameBrand(there, "zorro", BRAND).text).toBe(source);
  });

  it("renombra cada segmento de una ruta", () => {
    const { pascal } = brandForms(BRAND);
    expect(renamePath(`packages/ui/src/data/${pascal}Table.tsx`, BRAND, "zorro")).toBe(
      "packages/ui/src/data/ZorroTable.tsx"
    );
  });
});

describe("isValidBrand", () => {
  it("acepta minúsculas y dígitos que empiezan con letra", () => {
    expect(isValidBrand("zorro")).toBe(true);
    expect(isValidBrand("ds2")).toBe(true);
    expect(isValidBrand("Zorro")).toBe(false);
    expect(isValidBrand("mi-ds")).toBe(false);
    expect(isValidBrand("2ds")).toBe(false);
    expect(isValidBrand("")).toBe(false);
  });
});

describe("marca en el repo", () => {
  // Invariante del renombre mecánico: la marca aparece solo como `kapiuara`, `Kapiuara` o `KAPIUARA`. Incluye los archivos
  // nuevos sin commitear (no ignorados), así el error aparece antes de versionarlos.
  it("ningún archivo del repo la escribe con otra capitalización", () => {
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
      cwd: root,
      encoding: "utf8"
    })
      .split("\0")
      .filter((f) => f && existsSync(join(root, f)));
    const offenders = files.flatMap((file) => {
      const buffer = readFileSync(join(root, file));
      if (buffer.includes(0)) return [];
      const off = [...offCasings(file), ...offCasings(buffer.toString("utf8"))];
      return off.length > 0 ? [`${file}: ${[...new Set(off)].join(", ")}`] : [];
    });
    expect(offenders).toEqual([]);
    // Recorre todos los archivos del repo: con la máquina cargada puede pasar los 5 s por defecto.
  }, 30_000);
});
