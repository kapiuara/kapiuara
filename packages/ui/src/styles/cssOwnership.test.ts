import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/* Gate de estilos: cada clase `kapi-*` tiene UN solo dueño de su base.
 *
 * El defecto que cierra. `.kapi-filterchip` tuvo DOS dueños: `styles/kapi.css` la declaraba como
 * control de filtro (fondo de card, borde de 1.5px, radio `ctl-sm`, peso 700) y
 * `components/navigation/KapiFilterChips.css` la redeclaraba entera como píldora (transparente,
 * 1px, radio `pill`, peso 600). Dos reglas con la misma especificidad: gana la última del bundle,
 * y en el dist publicado de 0.10.0 la píldora quedó 149.892 bytes más abajo que la base (pos 29094
 * `background: var(--kapi-card)`, pos 178986 `background: 0 0`). O sea que los tres consumidores de
 * la base —el disparador de `KapiDropdown`, los botones de la barra de `KapiTable` y el buscador de
 * `demo/views/screens/PersonasListView.tsx`— se dibujaban como píldora transparente, la demo de la
 * propia librería incluida, durante trece versiones publicadas. Nada falla: el CSS no avisa, y las
 * baselines visuales fotografiaron el defecto desde el primer día, así que "no cambió" era cierto.
 *
 * Por qué el criterio NO es "dos archivos declaran la misma clase". En esta librería eso es el
 * patrón normal y DOCUMENTADO: `styles/kapi.css` tiene la base de todos los componentes y cada CSS
 * de componente agrega encima. Lo dicen sus propios encabezados: «los base viven en styles/kapi.css»
 * (`KapiAlert.css:1`), «sólo lo que no está en kapi.css» (`navigation.css:1`). Medido sobre `src` +
 * `demo`: 890 clases `kapi-*`, de las cuales 131 aparecen en más de un archivo. Un gate así reporta
 * 131, nadie lo lee, y el único real se esconde entre los 130 legítimos.
 *
 * El criterio que sí tiene filo: dos archivos distintos que fijan la misma familia de propiedades de
 * IDENTIDAD de la misma clase en posición de BASE. Las mismas 131 bajan a 1 —exactamente el defecto
 * de arriba, en 6 familias— y el resto pasa.
 *
 * Qué es "identidad": la caja que define el aspecto (display, background, border, border-radius,
 * padding y la familia font-*). Se agrupan shorthand y longhand en una familia para que
 * `background` en un archivo y `background-color` en otro no se escapen por escribirse distinto.
 * No se comparan los valores: dos dueños es el defecto AUNQUE hoy coincidan, porque el próximo
 * cambio en uno de los dos diverge en silencio y nadie se enteraría.
 *
 * Lo que deja pasar A PROPÓSITO, porque es el patrón de la casa y no un defecto:
 *
 * 1. Agregar encima sin tocar la identidad. `KapiToastContainer.css:20` declara `.kapi-toast` con
 *    `min-width: min(260px, 100%)` sobre el `min-width: 260px` de `kapi.css:2083`: conserva los
 *    260px y los acota al contenedor para que en pantalla angosta no desborde. Es un refinamiento
 *    deliberado, no una segunda opinión sobre el aspecto. Con "toda propiedad" en vez de las de
 *    identidad, el gate lo reportaría: medido, pasa de 1 clase a 2.
 * 2. Estado, variante y contexto. `.kapi-filterpill:hover`, `.kapi-filterpill.is-on`,
 *    `.kapi-filterpill--sm` y `.kapi-tabs--vertical .kapi-tab` no son la base: o la clase no es el
 *    sujeto de la regla, o el sujeto llega con un calificador. La base es la regla incondicional
 *    cuyo sujeto es la clase sola, con nada más arriba que la raíz `.kapi`.
 * 3. Reglas condicionales (`@media`, `@supports`, `@container`). `touch.css` sube el alto mínimo de
 *    los objetivos táctiles y `shell.css` reacomoda el layout por ancho: por naturaleza son
 *    overrides de un contexto, no la declaración de un aspecto. Un segundo dueño escondido en un
 *    `@media` se escapa, y es el precio aceptado de no reportar las dos familias de arriba.
 * 4. Dos declaraciones en el MISMO archivo. Un archivo es UN dueño: puede partir su propia base en
 *    las reglas que quiera, porque quien la edita ve las dos.
 *
 * Se escanean `src` y `demo`: `src` es lo que termina en `dist/kapi.css`, y el CSS del demo —que no
 * se publica— puede igual tapar una base y romper la demo, que es donde este defecto se vio.
 * Desde disco porque vitest vacía los imports de CSS, incluso con `?raw`.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCANNED = ["src", "demo"];

/** Familias de identidad: shorthand y longhands de una misma decisión de aspecto, juntos. */
const IDENTITY_FAMILIES: Record<string, readonly string[]> = {
  display: ["display"],
  background: ["background", "background-color", "background-image"],
  border: ["border", "border-width", "border-style", "border-color"],
  "border-radius": ["border-radius"],
  padding: [
    "padding",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "padding-inline",
    "padding-block"
  ],
  font: ["font", "font-family", "font-size", "font-weight", "font-style", "font-variant"]
};

const FAMILY_OF = new Map<string, string>(
  Object.entries(IDENTITY_FAMILIES).flatMap(([family, props]) => props.map((prop) => [prop, family]))
);

type Declaration = { prop: string; value: string };
type Rule = { selectors: string[]; declarations: Declaration[]; conditional: boolean; line: number };
/** Un archivo que fija una familia de identidad de una clase, con la declaración que lo prueba. */
type Owner = { file: string; line: number; family: string; declaration: string };

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });

/** Quita comentarios conservando los saltos de línea, así los números de línea siguen siendo reales. */
const stripComments = (css: string): string =>
  css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ""));

/**
 * Corta por un separador de PRIMER nivel: una coma dentro de `:is(...)` o `:not(...)` no separa
 * selectores, y un `;` dentro de un `var(..., fallback)` no separa declaraciones. Partir con un
 * `split` crudo convierte `:is(.kapi-input, .kapi-btn)` en el selector suelto `.kapi-btn`, que
 * parece una base y no lo es: así se colaban tres falsos positivos (`.kapi-btn`, `.kapi-inputbox`
 * y `.kapi-ctxlist`) que no existen en el CSS.
 */
const splitTopLevel = (text: string, separator: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    if (ch === separator && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
};

const parseDeclarations = (text: string): Declaration[] => {
  const declarations: Declaration[] = [];
  for (const piece of splitTopLevel(text, ";")) {
    const colon = piece.indexOf(":");
    if (colon < 0) continue;
    const prop = piece.slice(0, colon).trim().toLowerCase();
    const value = piece
      .slice(colon + 1)
      .trim()
      .replace(/\s+/g, " ");
    // Sólo propiedades CSS de verdad: descarta las custom properties y los restos de un selector
    // con pseudo-clase (`.kapi-filterpill:hover` también tiene un `:`).
    if (!/^[a-z][a-z0-9-]*$/.test(prop) || !value) continue;
    declarations.push({ prop, value });
  }
  return declarations;
};

/**
 * Reglas de un archivo, resolviendo el nesting nativo que usa este CSS (`kapi.css` escribe casi
 * todo anidado bajo `.kapi {`). Marca si la regla cuelga de un at-rule condicional.
 */
const parseRules = (css: string): Rule[] => {
  const rules: Rule[] = [];
  const src = stripComments(css);
  const stack: { selectors: string[] | null; conditional: boolean; line: number }[] = [];
  let buffer = "";
  let line = 1;
  const flush = (text: string): void => {
    const frame = stack[stack.length - 1];
    if (!frame?.selectors) return;
    const declarations = parseDeclarations(text);
    if (declarations.length === 0) return;
    rules.push({
      selectors: frame.selectors,
      declarations,
      conditional: frame.conditional,
      line: frame.line
    });
  };
  for (const ch of src) {
    if (ch === "\n") line += 1;
    if (ch === "{") {
      // Lo que quedó en el buffer son las declaraciones del bloque de afuera más el prelude de
      // este: el prelude es lo que viene después del último `;`.
      const cut = buffer.lastIndexOf(";");
      flush(buffer.slice(0, cut + 1));
      const prelude = buffer.slice(cut + 1).trim();
      buffer = "";
      const parent = stack[stack.length - 1];
      if (prelude.startsWith("@")) {
        const conditional = /^@(media|supports|container)\b/.test(prelude);
        stack.push({
          selectors: parent?.selectors ?? null,
          conditional: (parent?.conditional ?? false) || conditional,
          line
        });
        continue;
      }
      const parts = splitTopLevel(prelude, ",")
        .map((part) => part.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      const parentSelectors = parent?.selectors ?? null;
      stack.push({
        selectors:
          parentSelectors === null
            ? parts
            : parts.flatMap((part) =>
                parentSelectors.map((outer) =>
                  part.startsWith("&") ? part.replace(/^&/, outer) : `${outer} ${part}`
                )
              ),
        conditional: parent?.conditional ?? false,
        line
      });
      continue;
    }
    if (ch === "}") {
      flush(buffer);
      buffer = "";
      stack.pop();
      continue;
    }
    buffer += ch;
  }
  return rules;
};

const KAPI_CLASS = /^\.(kapi-[A-Za-z0-9_-]+)$/;

/** Compounds de un selector, sin partir dentro de un `:is(...)`. */
const compoundsOf = (selector: string): string[] =>
  splitTopLevel(selector.replace(/\s*[>+~]\s*/g, " "), " ")
    .map((part) => part.trim())
    .filter(Boolean);

/**
 * Clases cuya BASE declara este selector: la clase tiene que ser el sujeto de la regla, sola (sin
 * pseudo-clase, sin otra clase pegada, sin elemento) y sin más contexto arriba que la raíz `.kapi`.
 * Una lista `:is(...)`/`:where(...)` de clases sueltas en posición de sujeto cuenta como todas
 * ellas: `touch.css` usa esa forma, y así no alcanza con envolver una base en `:is()` para
 * esquivar el gate.
 */
const baseClassesOf = (selector: string): string[] => {
  const compounds = compoundsOf(selector);
  const subject = compounds[compounds.length - 1] ?? "";
  if (!compounds.slice(0, -1).every((compound) => compound === ".kapi")) return [];
  const single = KAPI_CLASS.exec(subject);
  if (single?.[1]) return [single[1]];
  const list = /^:(?:is|where)\((.*)\)$/.exec(subject);
  if (!list?.[1]) return [];
  const inner = splitTopLevel(list[1], ",").map((part) => part.trim());
  if (inner.length === 0 || !inner.every((part) => KAPI_CLASS.test(part))) return [];
  return inner.flatMap((part) => {
    const match = KAPI_CLASS.exec(part);
    return match?.[1] ? [match[1]] : [];
  });
};

/** Un solo barrido: dueños de cada base y los selectores de cada archivo. */
const scan = (): { owners: Map<string, Owner[]>; selectorsByFile: Map<string, string[]> } => {
  const owners = new Map<string, Owner[]>();
  const selectorsByFile = new Map<string, string[]>();
  for (const root of SCANNED) {
    for (const file of cssFiles(join(ROOT, root))) {
      const relativePath = relative(ROOT, file).split("\\").join("/");
      for (const rule of parseRules(readFileSync(file, "utf8"))) {
        const seen = selectorsByFile.get(relativePath) ?? [];
        seen.push(...rule.selectors);
        selectorsByFile.set(relativePath, seen);
        if (rule.conditional) continue;
        for (const selector of rule.selectors) {
          for (const className of baseClassesOf(selector)) {
            for (const { prop, value } of rule.declarations) {
              const family = FAMILY_OF.get(prop);
              if (!family) continue;
              const list = owners.get(className) ?? [];
              list.push({
                file: relativePath,
                line: rule.line,
                family,
                declaration: `${prop}: ${value}`
              });
              owners.set(className, list);
            }
          }
        }
      }
    }
  }
  return { owners, selectorsByFile };
};

const { owners: OWNERS, selectorsByFile: SELECTORS } = scan();

/** Archivos que declaran la base de `className`. */
const filesOwning = (className: string): string[] => [
  ...new Set((OWNERS.get(className) ?? []).map((owner) => owner.file))
];

/** Clases cuya base declaran dos archivos distintos, con la evidencia de cada uno. */
const collisions = (): string[] => {
  const reported: string[] = [];
  for (const [className, owners] of OWNERS) {
    const byFamily = new Map<string, Owner[]>();
    for (const owner of owners) {
      const list = byFamily.get(owner.family) ?? [];
      list.push(owner);
      byFamily.set(owner.family, list);
    }
    const shared = [...byFamily.entries()].filter(
      ([, list]) => new Set(list.map((owner) => owner.file)).size > 1
    );
    if (shared.length === 0) continue;
    const evidence = shared
      .map(([family, list]) => {
        const sites = [...new Map(list.map((owner) => [owner.file, owner])).values()]
          .map((owner) => `${owner.file}:${owner.line} (${owner.declaration})`)
          .join(" vs ");
        return `      ${family}: ${sites}`;
      })
      .join("\n");
    reported.push(
      `.${className} tiene ${shared.length} familia(s) de identidad con dos dueños:\n${evidence}`
    );
  }
  return reported.sort();
};

/** La clase como token entero: no matchea `kapi-filterchips` ni `kapi-filterchip__count`. */
const usesClass = (source: string, className: string): boolean =>
  new RegExp(`(?<![\\w-])${className}(?![\\w-])`).test(source);

/**
 * Si algún SELECTOR del archivo menciona la clase, en cualquier regla (base, estado o condicional).
 * Mira los selectores parseados y no el texto crudo a propósito: los encabezados de este repo
 * explican el defecto nombrando la clase, y un `includes` sobre el archivo daría positivo por la
 * prosa que justamente documenta por qué la clase ya no está ahí.
 */
const selectsClass = (file: string, className: string): boolean =>
  (SELECTORS.get(file) ?? []).some((selector) =>
    compoundsOf(selector).some((compound) =>
      splitTopLevel(compound.replace(/^:(?:is|where)\(|\)$/g, ""), ",").some((part) =>
        usesClass(part, className)
      )
    )
  );

const read = (relativePath: string): string => readFileSync(join(ROOT, relativePath), "utf8");

describe("una sola clase, un solo dueño de su base", () => {
  it("el scanner encuentra las bases del sistema (si esto da 0, se rompió y el gate pasa en falso)", () => {
    expect(OWNERS.size).toBeGreaterThan(300);
    // Anclas: una base anidada bajo `.kapi {` y otra escrita a nivel raíz, las dos formas del repo.
    expect(filesOwning("kapi-btn")).toContain("src/styles/kapi.css");
    expect(filesOwning("kapi-filterchips")).toContain("src/components/navigation/KapiFilterChips.css");
  });

  it("ninguna clase kapi-* tiene su base declarada en dos archivos", () => {
    const found = collisions();
    expect(found, `bases con dos dueños:\n${found.join("\n")}`).toEqual([]);
  });

  it("la base de .kapi-filterchip es sólo de kapi.css, que es la que esperan sus tres consumidores", () => {
    // Los tres usan la clase base para verse como control de filtro. Si alguien vuelve a declararla
    // en otro archivo, se rompen los tres de golpe y en silencio. El chip que antes dibujaba
    // KapiDropdown ahora lo dibuja `<KapiSelect variant="chip">` (S10), y Dropdown lo envuelve.
    //
    // El tercero era `demo/views/screens/PersonasListView.tsx`, que la escribía A MANO. Eso dejó de
    // ser cierto cuando esa pantalla pasó a `KapiSearchChip`, y está bien que haya dejado de serlo:
    // el demo no debería nombrar una clase interna. Ahora el consumidor es el componente, a través
    // de `searchChipClasses`.
    const consumers = [
      "src/components/inputs/KapiSelect.tsx",
      "src/components/data/KapiTableToolbar.tsx",
      "src/components/inputs/searchChipLogic.ts"
    ];
    for (const consumer of consumers) {
      expect(usesClass(read(consumer), "kapi-filterchip"), `${consumer} dejó de usar la clase base`).toBe(
        true
      );
    }
    expect(filesOwning("kapi-filterchip")).toEqual(["src/styles/kapi.css"]);
  });

  it("la píldora de KapiFilterChips tiene su propia clase, y es de su propio archivo", () => {
    const css = "src/components/navigation/KapiFilterChips.css";
    expect(filesOwning("kapi-filterpill")).toEqual([css]);
    // Y ninguna regla suya vuelve a tocar la clase base, ni para un estado ni dentro de un @media:
    // el gate de arriba sólo mira la base, así que un `.kapi-filterchip:hover` acá se le escaparía.
    // Lo que emite el className lo fija filterChipsLogic.test.ts.
    expect(selectsClass(css, "kapi-filterchip")).toBe(false);
    expect(selectsClass(css, "kapi-filterpill")).toBe(true);
  });
});
