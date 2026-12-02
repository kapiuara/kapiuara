import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(import.meta.dirname, "../..");
const leer = (rel: string) => readFileSync(join(RAIZ, rel), "utf8");
const sinComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
/**
 * La lista de hojas sale de la FUENTE del script, no de importarlo: un `.mjs` no tiene
 * declaraciones y el typecheck lo rechaza. Leerlo como texto además verifica lo que el build
 * realmente ejecuta, que es el archivo, no un módulo cargado aparte.
 */
const hojasDelBuild = (): string[] => {
  const lista = /export const HOJAS = \[([^\]]*)\]/.exec(leer("scripts/standalone-css.mjs"))?.[1];
  if (lista === undefined) throw new Error("scripts/standalone-css.mjs ya no declara HOJAS");
  return [...lista.matchAll(/"([^"]+)"/g)].map((m) => m[1] as string);
};

/**
 * Separa un selector en sus ramas por las comas de NIVEL SUPERIOR. Partir con `split(",")` a secas
 * rompe en `:is(table, pre, img)`: devuelve trozos sueltos como `pre` o `img)` que no están
 * calificados por nada, y el test falla sobre un selector perfectamente acotado. Lo encontró el
 * propio test al agregar la regla de los bloques anchos.
 */
const ramas = (selector: string): string[] => {
  const salida: string[] = [];
  let actual = "";
  let nivel = 0;
  for (const ch of selector) {
    if (ch === "(") nivel += 1;
    else if (ch === ")") nivel -= 1;
    if (ch === "," && nivel === 0) {
      salida.push(actual);
      actual = "";
    } else {
      actual += ch;
    }
  }
  salida.push(actual);
  return salida.map((r) => r.trim()).filter(Boolean);
};

const selectores = (css: string) =>
  sinComentarios(css)
    .match(/^[^{}]+(?=\{)/gm)
    ?.map((s) => s.trim().replace(/\s+/g, " ")) ?? [];

/**
 * El contrato de las entradas CSS opt-in. Son CSS y empaquetado, que es justo lo que ni los tests
 * de DOM ni el typecheck miran: jsdom no aplica estilos, y un export que apunta a un archivo que
 * el build no emite rompe recién en el consumidor.
 */
describe("las hojas opt-in: el export, el paso de build y el archivo", () => {
  it("cada hoja declarada por el build tiene su export y su fuente", () => {
    const pkg = JSON.parse(leer("package.json")) as {
      exports: Record<string, unknown>;
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.build).toContain("scripts/standalone-css.mjs");
    for (const hoja of hojasDelBuild()) {
      expect(pkg.exports[`./${hoja}.css`]).toBe(`./dist/${hoja}.css`);
      expect(existsSync(join(RAIZ, `src/styles/${hoja}.css`))).toBe(true);
    }
  });

  it("no hay un export opt-in sin su paso de build", () => {
    const pkg = JSON.parse(leer("package.json")) as { exports: Record<string, string> };
    // Las otras entradas CSS las emite el pipeline de Vite, no este script.
    const DEL_PIPELINE = ["./styles.css", "./styles.layered.css", "./base.css"];
    const declaradas = Object.keys(pkg.exports)
      .filter((k) => k.endsWith(".css") && !DEL_PIPELINE.includes(k))
      .map((k) => k.replace(/^\.\/|\.css$/g, ""));
    expect(declaradas.sort()).toEqual(hojasDelBuild().sort());
  });
});

/**
 * Pasa `"Public Sans", "Roboto Variable", system-ui, sans-serif` a los nombres de familia reales:
 * descarta los genéricos del final, que no son una fuente que nadie tenga que servir.
 */
const familias = (stack: string): string[] =>
  stack
    .split(",")
    .map((f) => f.trim().replace(/^["']|["']$/g, ""))
    .filter((f) => !["system-ui", "sans-serif", "serif", "monospace", "-apple-system"].includes(f));

/** `Public Sans` → `public-sans`, que es como fontsource nombra sus paquetes. */
const slug = (familia: string) => familia.toLowerCase().replace(/\s+/g, "-");

/**
 * Si un paquete de fontsource sirve esa familia, según su convención de nombres: la variable de
 * `@fontsource-variable/roboto` se llama **Roboto Variable**, no «Roboto Variable» aparte. Sin esto
 * el gate pediría un paquete `roboto-variable` que no existe.
 */
const sirve = (pkg: string, familia: string): boolean => {
  const base = pkg.split("/")[1];
  if (base === undefined) return false;
  // `@fontsource-variable/public-sans` registra **Public Sans Variable**, con el sufijo, y NO
  // «Public Sans». Aceptar las dos deja pasar un stack que nombra la familia sin sufijo: el CSS
  // carga, `document.fonts` la lista, y el texto igual sale en la genérica. Pasó: el demo del
  // portal quedó en Times New Roman con las dos fuentes cargadas y cero pedidos a Google.
  return pkg.startsWith("@fontsource-variable/") ? familia === `${base}-variable` : familia === base;
};

/** Los paquetes que importa cada hoja de fuentes publicada. */
const paquetesServidos = (): string[] => {
  const salida: string[] = [];
  for (const hoja of hojasDelBuild().filter((h) => h.startsWith("fonts"))) {
    for (const m of leer(`src/styles/${hoja}.css`).matchAll(/@import\s+["']([^"']+)["']/g)) {
      salida.push(m[1] as string);
    }
  }
  return salida;
};

describe("fuentes: la librería sirve TODAS las que nombra", () => {
  /**
   * El agujero que cierra: un preset nombraba `Public Sans` y `Bricolage Grotesque` y la librería
   * no publicaba ninguna forma de servirlas, así que cada consumidor tenía que acordarse de
   * instalarlas por su cuenta. Medido en los tres: uno las pedía a Google Fonts (la IP de cada
   * persona a un tercero), otro no instalaba ninguna y caía a `system-ui`, y el tercero self-hosteaba
   * una fuente que su stack ni nombra. Tres formas distintas de equivocarse con lo mismo.
   *
   * Una fuente que no se puede servir no es un default: es una promesa que se rompe en silencio,
   * porque el navegador cae al genérico sin avisar y la captura se ve "bien".
   */
  it("cada familia nombrada por un preset de institución tiene su hoja publicada", () => {
    const fuente = leer("src/hooks/institutionLogic.ts");
    const stacks = [...fuente.matchAll(/font(?:Heading)?:\s*([A-Z_]+|["'][^"']+["'])/g)].map(
      (m) => m[1] as string
    );
    // Los stacks del preset salen por constante (UCU_FONT), así que se resuelven a su valor.
    const resueltos = stacks.map((s) => {
      if (!s.startsWith("'") && !s.startsWith('"')) {
        const def = new RegExp(`const ${s} =\\s*(['"\`])([\\s\\S]*?)\\1`).exec(fuente);
        return def?.[2] ?? "";
      }
      return s.replace(/^["']|["']$/g, "");
    });
    expect(resueltos.length).toBeGreaterThan(0);

    const servidos = paquetesServidos();
    // Sólo la PRIMERA familia de cada stack: es la que el preset promete y la que el navegador
    // usa si está. Las de atrás son degradación elegante («si justo tenés la estática»), y
    // exigirlas obligaría a publicar una hoja por cada fallback que alguien quiera listar.
    const prometidas = resueltos.map((stack) => familias(stack)[0]).filter((f): f is string => !!f);
    const sinServir = [...new Set(prometidas.map(slug))].filter(
      (s) => !servidos.some((pkg) => sirve(pkg, s))
    );

    expect(
      sinServir,
      `estas familias las nombra un preset y la librería no publica hoja que las sirva: ${sinServir.join(", ")}`
    ).toEqual([]);
  });

  it("la familia por defecto de --kapi-font también se sirve", () => {
    const token = /--kapi-font:\s*([^;]+);/.exec(leer("../tokens/tokens.css"))?.[1] ?? "";
    const servidos = paquetesServidos();
    const principal = familias(token)[0] as string;
    expect(servidos.some((pkg) => sirve(pkg, slug(principal)))).toBe(true);
  });

  it("ninguna hoja de fuentes pide una fuente por red a un tercero", () => {
    for (const hoja of hojasDelBuild().filter((h) => h.startsWith("fonts"))) {
      const css = leer(`src/styles/${hoja}.css`);
      expect(css, `${hoja}.css pide una fuente por red`).not.toMatch(/https?:\/\//);
    }
  });
});

describe("host.css: el reset del host", () => {
  it("resuelve el problema que dice resolver: margen 0 en html y body", () => {
    expect(sinComentarios(leer("src/styles/host.css"))).toMatch(/html\s*,\s*body\s*\{[^}]*margin:\s*0/);
  });

  it("NO toca nada más que html, body y la raíz de la app", () => {
    // Si alguien le agrega un reset de `*`, de tipografía o de componentes, esto se pone en rojo:
    // la hoja existe para UN problema medido, no para ser un reset de propósito general.
    expect(selectores(leer("src/styles/host.css"))).toEqual(["html, body", "html, body, body > #root"]);
  });
});

describe("prose.css: la capa de documento", () => {
  it("no puede escapar del bloque de prosa", () => {
    // Esta hoja estiliza elementos DESNUDOS (`p`, `ul`, `table`), así que un selector que se
    // escape del contenedor le pisa la tipografía a la app entera. Todos tienen que estar
    // calificados por `.kapi-prose`: es la diferencia entre una capa opt-in y un reset.
    // Las at-rules (`@media print`) no son selectores: lo que se mira son las reglas de adentro.
    const fuera = selectores(leer("src/styles/prose.css"))
      .filter((s) => !s.startsWith("@"))
      .filter((s) => ramas(s).some((rama) => !rama.includes(".kapi-prose")));
    expect(fuera).toEqual([]);
  });

  it("fija las tres cifras de legibilidad que justifican la hoja", () => {
    const css = sinComentarios(leer("src/styles/prose.css"));
    const raiz = /\.kapi\s+\.kapi-prose\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    // Interlineado de cuerpo: 1.5 es el piso que citan las guías, 1.6-1.7 lo recomendado con
    // columna ancha. Sin unidad, para que escale con el tamaño que elija el usuario.
    const lh = /--kapi-prose-lh:\s*([\d.]+)\s*;/.exec(raiz)?.[1];
    expect(Number(lh)).toBeGreaterThanOrEqual(1.5);
    // Medida: el rango que repiten las fuentes es 50-75 caracteres. Antes de esta hoja la wiki
    // medía 108 y por eso se leía mal.
    const ancho = /--kapi-prose-measure:\s*(\d+)ch\s*;/.exec(raiz)?.[1];
    expect(Number(ancho)).toBeGreaterThanOrEqual(50);
    expect(Number(ancho)).toBeLessThanOrEqual(75);
    // Y el cuerpo en 1rem: la escala `--kapi-fs-*` del sistema es de UI densa (body 13.5px) y en
    // prosa se lee chica. `rem` respeta el tamaño base que el usuario configuró en el navegador.
    expect(raiz).toMatch(/font-size:\s*1rem/);
  });

  it("una tabla pelada sigue siendo tabla de ancho entero: el marco de scroll es opt-in", () => {
    // Compatibilidad: por defecto la tabla del documento no cambia de `display` ni de ancho. Sólo
    // el wrapper `kapi-prose-table` o el contenedor `kapi-prose--scroll-tables` la hacen scrollear.
    const css = sinComentarios(leer("src/styles/prose.css")).split("@media print")[0] ?? "";
    expect(css).toMatch(/\.kapi \.kapi-prose table\s*\{[^}]*width:\s*100%/);
    const pelada = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) =>
      (sel ?? "").split(",").some((rama) => /\.kapi-prose > table$/.test(rama.trim()))
    );
    expect(pelada.length).toBeGreaterThan(0);
    for (const [, , cuerpo] of pelada) expect(cuerpo).not.toMatch(/display|width/);
    // Sin `display: block` el `overflow-x` de una tabla no hace nada: eso es lo que activa el opt-in.
    const marco =
      /\.kapi \.kapi-prose \.kapi-prose-table,\s*\.kapi \.kapi-prose--scroll-tables > table\s*\{([^}]*)\}/.exec(
        css
      )?.[1];
    expect(marco).toMatch(/display:\s*block/);
    expect(marco).toMatch(/overflow-x:\s*auto/);
    expect(marco).toMatch(/max-width:\s*100%/);
  });

  it("imprime: sin el chrome interactivo, con la URL de los enlaces externos y sin scroll", () => {
    const css = sinComentarios(leer("src/styles/prose.css"));
    const print = css.slice(css.indexOf("@media print"));
    expect(print.length).toBeLessThan(css.length);
    expect(print).toMatch(/\.kapi-noprint/);
    expect(print).toMatch(/a\[href\^="http"\]::after\s*\{[^}]*attr\(href\)/);
    expect(print).toMatch(/white-space:\s*pre-wrap/);
    expect(print).toMatch(/break-inside:\s*avoid/);
    // Dentro de `KapiShell` la raíz mide una pantalla y `<main>` scrollea: en papel crecen.
    expect(print).toMatch(/\.kapi:has\(\.kapi-prose\)\s*\{[^}]*height:\s*auto/);
  });

  it("ata el título al texto que encabeza, no al que termina", () => {
    // Margen de arriba mayor que el de abajo. Con los dos iguales el título flota entre bloques y
    // hay que leer para saber a cuál pertenece; es el ritmo, no un detalle de gusto.
    const css = sinComentarios(leer("src/styles/prose.css"));
    const m = /margin-block:\s*([\d.]+)em\s+([\d.]+)em/.exec(css);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeGreaterThan(Number(m?.[2]));
  });
});

describe("KapiRoot fullscreen: el contrato vive en el CSS, no en la clase", () => {
  it("`.kapi` ya trae el alto de ventana: eso es lo que `fullscreen` deja pasar", () => {
    expect(leer("src/styles/shell.css")).toMatch(/\.kapi\s*\{[^}]*height:\s*100dvh/);
  });

  it("`kapi--embed` es lo que lo deshace, y por eso `fullscreen` lo omite", () => {
    const embed = /\.kapi\.kapi--embed\s*\{([^}]*)\}/.exec(leer("src/components/layout/KapiRoot.css"));
    expect(embed).not.toBeNull();
    // Si alguna de estas dos se va de la regla, omitir la clase deja de dar pantalla completa
    // y `fullscreen` pasaría a no hacer nada, con sus tests de clase igual de verdes.
    expect(embed?.[1]).toMatch(/height:\s*auto/);
    expect(embed?.[1]).toMatch(/display:\s*block/);
  });
});
