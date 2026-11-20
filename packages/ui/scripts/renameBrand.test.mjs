import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BRAND,
  PREFIX,
  brandForms,
  isValidBrand,
  offCasings,
  protectedBy,
  renameBrand,
  renamePath
} from "./renameBrand.mjs";

// Los dos tokens del repo se renombran con el mismo motor, así que las invariantes se corren
// sobre los dos: la marca (`kapiuara`, scope/dominio/org) y el prefijo (`kapi`, código y CSS).
const TOKENS = [
  ["marca", BRAND],
  ["prefijo", PREFIX]
];

describe.each(TOKENS)("renameBrand (%s)", (_rol, token) => {
  it("conserva la forma de cada aparición", () => {
    const { lower, pascal, upper } = brandForms(token);
    const source = `import { ${pascal}Button } from "@${lower}/ui"; .${lower}{--${lower}-primary:red} ${upper}_LIMIT`;
    const { text, count } = renameBrand(source, token, "zorro");
    expect(text).toBe(`import { ZorroButton } from "@zorro/ui"; .zorro{--zorro-primary:red} ZORRO_LIMIT`);
    expect(count).toBe(5);
  });

  it("no toca los nombres de terceros que contienen la marca", () => {
    expect(renameBrand("choca con Capy.ai y HappyCapy", token, "zorro").text).toBe(
      "choca con Capy.ai y HappyCapy"
    );
  });

  it("lanza ante otra capitalización en vez de adivinar", () => {
    const odd = token.charAt(0) + token.slice(1).toUpperCase();
    expect(() => renameBrand(`x ${odd} y`, token, "zorro")).toThrow(odd);
  });

  it("ida y vuelta deja el texto igual", () => {
    const { lower, pascal } = brandForms(token);
    const source = `${pascal}Select ${lower}sel ${lower}:theme`;
    const there = renameBrand(source, token, "zorro").text;
    expect(renameBrand(there, "zorro", token).text).toBe(source);
  });

  it("renombra cada segmento de una ruta", () => {
    const { pascal } = brandForms(token);
    expect(renamePath(`packages/ui/src/data/${pascal}Table.tsx`, token, "zorro")).toBe(
      "packages/ui/src/data/ZorroTable.tsx"
    );
  });

  it("no deja números del texto confundidos con marcadores internos", () => {
    const { lower } = brandForms(token);
    const source = `.${lower}{--${lower}-space-2:4px;border:1.5px;z-index:3} Capy.ai 0 1 2 3 4`;
    expect(renameBrand(source, token, "zorro").text).toBe(
      ".zorro{--zorro-space-2:4px;border:1.5px;z-index:3} Capy.ai 0 1 2 3 4"
    );
  });
});

describe("los dos tokens no se pisan", () => {
  // `kapi` es substring de `kapiuara`: sin enmascarar la marca, renombrar el prefijo le comería el
  // principio y dejaría `@zorrouara/ui`. El orden importa: de más largo a más corto.
  it("renombrar el prefijo preserva la marca", () => {
    const source = `import { ${brandForms(PREFIX).pascal}Button } from "@${BRAND}/ui"; github.com/${BRAND}`;
    expect(renameBrand(source, PREFIX, "zorro").text).toBe(
      `import { ZorroButton } from "@${BRAND}/ui"; github.com/${BRAND}`
    );
  });

  it("renombrar la marca preserva el prefijo del código", () => {
    const source = `import { ${brandForms(PREFIX).pascal}Button } from "@${BRAND}/ui";`;
    expect(renameBrand(source, BRAND, "zorro").text).toBe(
      `import { ${brandForms(PREFIX).pascal}Button } from "@zorro/ui";`
    );
  });

  it("protectedBy enmascara solo el token más largo", () => {
    expect(protectedBy(PREFIX)).toEqual(Object.values(brandForms(BRAND)));
    expect(protectedBy(BRAND)).toEqual([]);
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

/**
 * ¿Es un archivo que se puede leer? No alcanza con `existsSync`.
 *
 * `git ls-files --others` NO desciende a un repositorio anidado: lo emite como **una sola entrada
 * de directorio** con barra final. Un `git worktree` creado dentro del repo es exactamente eso, y
 * `.claude/worktrees/` es donde los pone Claude Code, así que aparece cada vez que alguien
 * paraleliza trabajo acá. Con `existsSync` la entrada pasaba el filtro y `readFileSync` tiraba
 * `EISDIR: illegal operation on a directory`, que no dice nada de lo que realmente pasó.
 *
 * Un gate que explota por el entorno en vez de por lo que mide es un gate que se empieza a ignorar.
 */
const esArchivo = (ruta) => {
  try {
    return statSync(ruta).isFile();
  } catch {
    // Un enlace roto o una carrera con otro proceso no son el objeto de este gate.
    return false;
  }
};

describe("marca y prefijo en el repo", () => {
  // Invariante del renombre mecánico: cada token aparece solo en sus tres formas (`kapi`, `Kapi`,
  // `KAPI` y lo mismo para `kapiuara`). Incluye los archivos nuevos sin commitear (no ignorados),
  // así el error aparece antes de versionarlos.
  it("ningún archivo del repo los escribe con otra capitalización", () => {
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
      cwd: root,
      encoding: "utf8"
    })
      .split("\0")
      .filter((f) => f && esArchivo(join(root, f)));
    const offenders = files.flatMap((file) => {
      const buffer = readFileSync(join(root, file));
      if (buffer.includes(0)) return [];
      const content = buffer.toString("utf8");
      const off = [BRAND, PREFIX].flatMap((token) => [
        ...offCasings(file, token),
        ...offCasings(content, token)
      ]);
      return off.length > 0 ? [`${file}: ${[...new Set(off)].join(", ")}`] : [];
    });
    expect(offenders).toEqual([]);
    // Recorre todos los archivos del repo dos veces: con la máquina cargada puede pasar los 5 s por defecto.
  }, 60_000);
});
