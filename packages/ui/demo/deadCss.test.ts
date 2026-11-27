import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * CSS muerto del demo: una clase que su hoja define y que nadie usa. jsdom no aplica CSS y la
 * regresión visual sólo fotografía la primera pantalla de cada ruta, así que una regla huérfana no
 * rompe nada y se acumula. Medido al armar este gate: 60 candidatas crudas, 23 con los filtros 1 y
 * 2, 7 reales. Esas 7 se borraron; este test pide que la cuenta siga en cero.
 *
 * Si te sale una candidata nueva que NO es muerta, no agrandes `EXCEPCIONES`: casi seguro es un
 * cuarto modo de construir clases que el detector no entiende. Entendelo y arreglá el detector.
 *
 * El detector NAIVE (clase definida en el CSS y buscada literal en el demo) borra CSS vivo. Tres
 * casos lo rompen, y los tres están medidos; el que lo lea para «simplificarlo» tiene que saber
 * por qué cada uno está:
 *
 * 1. TEMPLATE LITERALS. `className={`kapi-tl-dot scr-tl__dot--${e.tone}`}` no contiene nunca el
 *    texto `scr-tl__dot--success`: el CSS define `.scr-tl__dot--success` y el código sólo tiene el
 *    prefijo. Un primer detector buscaba `([a-z][\w-]*?)\$\{` y fallaba con los tres ejemplos
 *    reales (`scr-tl__dot--`, `dg-dot--`, `scr__grade--`), porque exigía que el literal ARRANCARA
 *    con la clase y acá viene precedida de otra (`kapi-tl-dot `). El prefijo útil es el que
 *    precede a CUALQUIER `${`, esté donde esté el literal: se toma el trozo `[\w-]+` pegado a la
 *    llave, y una clase del CSS que empiece con él está viva.
 *
 * 2. CLASES DE LA LIBRERÍA QUE EL DEMO PISA. El demo redefine clases que emite `src/` (el caso
 *    real: `kapisel__opt`, que está en el CSS del demo, no aparece en el código del demo y está
 *    viva porque la dibuja la librería). Filtrar por el prefijo `kapi-` no sirve: `kapisel__opt`
 *    no lo lleva. El criterio es que la clase aparezca en `src/`, código o CSS, y lo mismo vale
 *    para los prefijos de template literals de `src/`.
 *
 * 3. COMENTARIOS. Se sacan del CSS antes de buscar selectores y del código antes de buscar usos:
 *    un comentario que NOMBRA una clase (para explicar por qué se borró, o qué dibuja) no es un
 *    uso, y contarlo mantendría viva una regla muerta. Es el mismo cuidado de
 *    `panelMiniKeep.test.ts`, por el mismo motivo: el comentario de la regla nombra la clase.
 *
 * Los tests (`*.test.ts(x)`) no cuentan como uso: una clase que sólo la menciona un test no la
 * dibuja ninguna pantalla.
 */

const ROOT = join(import.meta.dirname, "..");
const DEMO = join(ROOT, "demo");
const SRC = join(ROOT, "src");

/**
 * Clases que el detector no puede derivar y que están vivas, cada una con el motivo. Vacía a
 * propósito: la entrada nueva tiene que explicar qué no pudo ver el detector.
 */
const EXCEPCIONES: Record<string, string> = {};

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    // statSync().isDirectory(), no existsSync: ver el gotcha de los repositorios anidados.
    if (statSync(full).isDirectory()) return name === "node_modules" ? [] : walk(full);
    return [full];
  });

const isTest = (file: string): boolean => /\.test\.tsx?$/.test(file);
const isCode = (file: string): boolean => /\.(tsx?|jsx?|mjs|html)$/.test(file) && !isTest(file);

/** Comentarios de bloque, los mismos en CSS y en JS. */
const stripBlockComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/**
 * Comentarios de línea de JS. El `(?<![:"'`\w])` evita comerse `https://…` o una barra dentro de
 * un string: sólo cuenta un `//` que no viene pegado a `:` ni a una comilla.
 */
const stripLineComments = (code: string): string => code.replace(/(?<![:"'`\w])\/\/.*$/gm, "");

const stripCodeComments = (code: string): string => stripLineComments(stripBlockComments(code));

/**
 * Clases que un SELECTOR nombra. Recorre la hoja y sólo mira el texto que precede a un `{` y no
 * empieza con `@` (el preludio de un `@media` no es un selector); lo que queda entre `;` o `}` y
 * el siguiente `{` es el selector, así las declaraciones (`0.5s`, `url(a.png)`, `.5`) no se leen
 * como clases. Los atributos y strings se quitan antes: `[href$=".pdf"]` no es la clase `.pdf`.
 */
const classesOfCss = (css: string): string[] => {
  const found: string[] = [];
  let buffer = "";
  for (const ch of stripBlockComments(css)) {
    if (ch === "{") {
      const selector = buffer.trim();
      if (!selector.startsWith("@")) {
        const limpio = selector.replace(/\[[^\]]*\]/g, "").replace(/(["'])[^"']*\1/g, "");
        for (const m of limpio.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) found.push(m[1] as string);
      }
      buffer = "";
    } else if (ch === "}" || ch === ";") {
      buffer = "";
    } else {
      buffer += ch;
    }
  }
  return found;
};

/** Palabras que el código escribe tal cual: `className="a b"`, `"kapisel__opt"`, `clsx("x", …)`. */
const wordsOfCode = (code: string): Set<string> =>
  new Set(stripCodeComments(code).match(/[A-Za-z_][\w-]*/g) ?? []);

/**
 * Prefijos de template literals: el trozo de nombre pegado a un `${`, en cualquier parte del
 * literal, pero SÓLO si parece el tallo de una clase: termina en `-` o `_` (`scr-tl__dot--`,
 * `dg-dot--`, `kapisel--`) y tiene al menos 4 caracteres.
 *
 * Sin ese filtro el gate entero queda neutralizado, y esto está medido: el recorrido crudo sobre
 * `demo/` da 32 prefijos, 6 de ellos de UNA letra (`m`, `A`, `n`, `L`, `p`, `s`, de paths SVG como
 * `M${x} L${y}` y de plurales como `día${s}`), más `x-` y `of-`. Con el prefijo `s`, la condición
 * `name.startsWith(prefix)` daba por viva a cualquier clase que empezara con `s` (`scr-plan__year`
 * incluida), y con `m`, `n`, `p`, `a`, `l` lo mismo: el test de integración pasaba en verde con una
 * clase muerta puesta.
 *
 * El `(?<![\w-])` descarta las CUSTOM PROPERTIES: `--kapi-${key}` (themeEditorLogic) y
 * `var(--kapi-${tone})` (KapiSparkline) darían el prefijo `kapi-`, que cubre por texto a toda clase
 * `kapi-*` de la librería que el demo pise: así se escapaba `kapi-persp__btn`, muerta de verdad. Un
 * token `--kapi-primary` no es la clase `.kapi-primary`. Una clase BEM como `kapi-fab-wrap--${x}`
 * no se ve afectada: lo que precede al prefijo es una palabra, no un `-`.
 *
 * No se restringe a `className={...}` porque `src/` arma clases también en
 * arrays y helpers (`[..., `kapi-badge--${color}`].join(" ")`), y ahí no hay `className` cerca.
 */
const MIN_PREFIX_LENGTH = 4;
const prefixesOfCode = (code: string): string[] =>
  [...stripCodeComments(code).matchAll(/(?<![\w-])([A-Za-z_][\w-]*[-_])\$\{/g)]
    .map((m) => m[1] as string)
    .filter((prefix) => prefix.length >= MIN_PREFIX_LENGTH);

type Uses = { words: Set<string>; prefixes: Set<string>; cssClasses: Set<string> };

const collect = (dir: string): Uses => {
  const uses: Uses = { words: new Set(), prefixes: new Set(), cssClasses: new Set() };
  for (const file of walk(dir)) {
    const text = readFileSync(file, "utf8");
    if (file.endsWith(".css")) {
      for (const name of classesOfCss(text)) uses.cssClasses.add(name);
    } else if (isCode(file)) {
      for (const w of wordsOfCode(text)) uses.words.add(w);
      for (const p of prefixesOfCode(text)) uses.prefixes.add(p);
    }
  }
  return uses;
};

/** Las clases definidas por el CSS del demo, por archivo (ruta relativa a `packages/ui`). */
const definedByDemo = (): Map<string, Set<string>> => {
  const out = new Map<string, Set<string>>();
  for (const file of walk(DEMO).filter((f) => f.endsWith(".css"))) {
    out.set(relative(ROOT, file), new Set(classesOfCss(readFileSync(file, "utf8"))));
  }
  return out;
};

const isUsedIn = (name: string, uses: Uses): boolean =>
  uses.words.has(name) || [...uses.prefixes].some((prefix) => name.startsWith(prefix));

describe("CSS del demo · clases definidas que nadie usa", () => {
  const demo = collect(DEMO);
  const lib = collect(SRC);

  it("cada clase de las hojas del demo la usa el demo o la dibuja la librería", () => {
    const muertas: string[] = [];
    for (const [file, classes] of definedByDemo()) {
      for (const name of classes) {
        if (name in EXCEPCIONES) continue;
        // Caso 2: la librería la emite (código) o la define (CSS) → el demo sólo la pisa.
        const viveEnLaLibreria = isUsedIn(name, lib) || lib.cssClasses.has(name);
        if (isUsedIn(name, demo) || viveEnLaLibreria) continue;
        muertas.push(`${file}: .${name}`);
      }
    }
    expect(
      muertas,
      `Clases que el CSS del demo define y que ningún código usa (borrá la regla entera):\n  ${muertas.join("\n  ")}`
    ).toEqual([]);
  });

  it("las excepciones declaradas siguen siendo necesarias", () => {
    // Una excepción que el detector ya resuelve (o cuya clase ya no existe) es ruido que tapa el
    // próximo hueco: se borra.
    const definidas = new Set([...definedByDemo().values()].flatMap((s) => [...s]));
    for (const name of Object.keys(EXCEPCIONES)) {
      expect(definidas.has(name), `.${name} ya no está en ningún CSS del demo`).toBe(true);
      expect(
        isUsedIn(name, demo) || isUsedIn(name, lib) || lib.cssClasses.has(name),
        `.${name} ya la detecta el gate: sacala de EXCEPCIONES`
      ).toBe(false);
    }
  });

  describe("el detector (los tres casos que borran CSS vivo)", () => {
    const usesOf = (code: string): Uses => ({
      words: wordsOfCode(code),
      prefixes: new Set(prefixesOfCode(code)),
      cssClasses: new Set()
    });

    it("caso 1: el prefijo de un template literal cuenta aunque no arranque el literal", () => {
      const code = [
        "<i className={`kapi-tl-dot scr-tl__dot--${e.tone}`} />",
        "<i className={`dg-dot dg-dot--${def.tono}`} />",
        "<i className={`scr__grade scr__grade--${c.tone}`} />"
      ].join("\n");
      const uses = usesOf(code);
      expect(isUsedIn("scr-tl__dot--success", uses)).toBe(true);
      expect(isUsedIn("dg-dot--warn", uses)).toBe(true);
      expect(isUsedIn("scr__grade--ok", uses)).toBe(true);
      expect(isUsedIn("scr-tl__other", uses)).toBe(false);
    });

    it("caso 1, el reverso: un `${}` que no nombra una clase no habilita media hoja", () => {
      // El defecto real: el prefijo `s` (de `día${s}`) daba por viva a `scr-plan__year`.
      const uses = usesOf("const d = `M${x} L${y}`; const t = `día${s}`; const u = `x-${a} of-${b}`;");
      expect(uses.prefixes.size).toBe(0);
      expect(isUsedIn("scr-plan__year", uses)).toBe(false);
      expect(isUsedIn("scr-plan__year", usesOf("`s${a}` `m${a}` `p${a}` `A${a}`"))).toBe(false);
    });

    it("caso 1, el reverso: una custom property `--kapi-${x}` no nombra una clase", () => {
      // El defecto real: el prefijo `kapi-` daba por viva a `kapi-persp__btn`.
      const uses = usesOf("const a = `--kapi-${key}`; const b = `var(--kapi-${tone})`;");
      expect(uses.prefixes.size).toBe(0);
      expect(isUsedIn("kapi-persp__btn", uses)).toBe(false);
      // La clase BEM con el mismo prefijo sí cuenta.
      expect(isUsedIn("kapi-fab-wrap--x", usesOf("`kapi-fab-wrap--${c}`"))).toBe(true);
    });

    it("caso 3: un comentario que nombra la clase no la mantiene viva", () => {
      const uses = usesOf('// .scr-ctx__id se borró\n/* demo-toolbar */\nconst a = "x";');
      expect(isUsedIn("scr-ctx__id", uses)).toBe(false);
      expect(isUsedIn("demo-toolbar", uses)).toBe(false);
      expect(isUsedIn("x", uses)).toBe(true);
      // Una URL no empieza un comentario de línea.
      expect(isUsedIn("viva", usesOf('const u = "https://a.b"; const k = "viva";'))).toBe(true);
    });

    it("caso 3, en CSS: la clase de un comentario no es un selector", () => {
      expect(classesOfCss("/* .fantasma { color: red } */ .real { color: red }")).toEqual(["real"]);
      expect(classesOfCss(".a { transition: opacity 0.5s; background: url(x.png); }")).toEqual(["a"]);
      expect(classesOfCss('@media (x) { .b[href$=".pdf"] > .c { top: 0 } }')).toEqual(["b", "c"]);
    });
  });
});
