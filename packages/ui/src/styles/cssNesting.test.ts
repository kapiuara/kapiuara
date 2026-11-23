import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/* Gate de estilos: una regla no queda anidada adentro de un bloque BEM ajeno.
 *
 * El defecto que cierra, medido. Las seis reglas de `KapiShortcutsHelp` se agregaron ANTES de la
 * llave de cierre de `.kapi-ctxmenu--sub` (que abre en una línea y cierra 40 líneas más abajo), con
 * indentación de dos espacios que las hacía ver como reglas hermanas de nivel superior. Por anidado
 * CSS cada `.kapi-shortcuts__*` se convirtió en `.kapi-ctxmenu--sub .kapi-shortcuts__*`, y el modal
 * de atajos no se dibuja NUNCA dentro de un submenú contextual: el componente salía sin una sola de
 * sus reglas de layout —sin flex en la fila, sin orden de las teclas, sin separación entre grupos—.
 *
 * Por qué no lo cazó nada. jsdom no aplica CSS, así que ningún test DOM lo ve. `cssOwnership` mira
 * quién es dueño de la identidad de una clase, y acá el dueño es correcto. El gate de pertenencia de
 * hojas mira que el componente llegue por imports a la hoja que define sus clases, y llega:
 * `KapiShortcutsHelp` importa `overlays.css`. Y no hay baseline visual con el diálogo abierto, así
 * que la regresión visual pasó en verde sin haber fotografiado el componente nunca.
 *
 * El criterio NO es "hay anidado". Anidar bajo la raíz `.kapi` es el patrón normal y pervasivo del
 * repo (1499 reglas), y anidar bajo el PROPIO bloque es correcto. Lo que se mide es anidar bajo un
 * bloque BEM con el que el anidado no comparte ningún bloque: ahí el selector resultante pide una
 * combinación que el DOM del componente no produce. Medido sobre todo `src/`, eso da 26 casos: 20 de
 * un anidado intencional de `KapiTable` (declarado abajo con su motivo) y los 6 del defecto.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });

/** Quita comentarios conservando los saltos de línea, así los números de línea siguen siendo reales. */
const stripComments = (css: string): string =>
  css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ""));

/** Los bloques BEM que nombra un selector: `.kapi-shortcuts__row` → `kapi-shortcuts`. */
const blocksOf = (selector: string): Set<string> =>
  new Set([...selector.matchAll(/\.(kapi-[a-z0-9]+)/g)].map((match) => match[1] as string));

type Anidado = { line: number; parent: string; selector: string };

/*
 * Un anidado ajeno: regla de estilo adentro de otra regla de estilo, donde el padre nombra al menos
 * un bloque `kapi-*` y el hijo no comparte ninguno con él.
 *
 * Las at-rules (`@media`, `@supports`, `@container`) NO cuentan como padre: una regla dentro de un
 * `@media` sigue siendo de nivel superior. Y un selector con `&` queda afuera: ahí el anidado es
 * explícito y quien lo escribe está nombrando al padre a propósito.
 */
const crossBlockNesting = (css: string): Anidado[] => {
  const limpio = stripComments(css);
  const out: Anidado[] = [];
  const pila: string[] = [];
  let buf = "";
  let line = 1;
  for (const ch of limpio) {
    if (ch === "\n") {
      line += 1;
      buf += ch;
      continue;
    }
    if (ch === "{") {
      // Sólo lo que va después del último `;`: con anidado, `buf` arrastra las declaraciones
      // previas de la regla padre, y quedarían pegadas al selector del hijo.
      const prelude = (buf.split(";").pop() ?? "").replace(/\s+/g, " ").trim();
      const parent = [...pila].reverse().find((p) => p !== "" && !p.startsWith("@"));
      if (parent !== undefined && prelude !== "" && !prelude.startsWith("@") && !prelude.includes("&")) {
        const padre = blocksOf(parent);
        const hijo = blocksOf(prelude);
        if (padre.size > 0 && hijo.size > 0 && ![...hijo].some((b) => padre.has(b))) {
          out.push({ line, parent, selector: prelude });
        }
      }
      pila.push(prelude);
      buf = "";
    } else if (ch === "}") {
      pila.pop();
      buf = "";
    } else {
      buf += ch;
    }
  }
  return out;
};

/*
 * Los anidados ajenos que SÍ son intencionales, con el motivo. La lista es chica a propósito: cada
 * entrada es una relación real entre dos componentes, no una excusa para un selector cómodo.
 */
const ANIDADO_DECLARADO: Record<string, { parent: string; block: string; motivo: string }[]> = {
  "src/components/data/KapiTable.css": [
    {
      parent: ".kapi .kapi-table-shell--cards",
      block: "kapi-table2",
      motivo:
        "`density=\"card\"` es la FORMA de las filas, no un componente aparte: la cáscara " +
        "`.kapi-table-shell--cards` envuelve a la tabla `.kapi-table2`, así que el anidado describe " +
        "la relación real del DOM y estas reglas sólo valen dentro de una cáscara en modo card."
    }
  ]
};

const declarado = (file: string, caso: Anidado): boolean =>
  (ANIDADO_DECLARADO[file] ?? []).some(
    (entry) => entry.parent === caso.parent && blocksOf(caso.selector).has(entry.block)
  );

const todos = (): { file: string; casos: Anidado[] }[] =>
  cssFiles(join(ROOT, "src"))
    .map((full) => ({
      file: relative(ROOT, full).split("\\").join("/"),
      casos: crossBlockNesting(readFileSync(full, "utf8"))
    }))
    .filter(({ casos }) => casos.length > 0);

describe("anidado CSS entre bloques", () => {
  it("ninguna regla queda anidada en un bloque BEM ajeno sin declararlo", () => {
    const fugas = todos().flatMap(({ file, casos }) =>
      casos
        .filter((caso) => !declarado(file, caso))
        .map((caso) => `${file}:${caso.line}  ${caso.parent} { ${caso.selector} }`)
    );
    expect(fugas).toEqual([]);
  });

  it("cada anidado declarado sigue estando ahí", () => {
    // Para que la lista no se vuelva folclore: una excepción que dejó de ser cierta tiene que
    // sacarse, no quedar como comentario de algo que ya no pasa.
    const vistos = todos();
    const faltan: string[] = [];
    for (const [file, entries] of Object.entries(ANIDADO_DECLARADO)) {
      const casos = vistos.find((v) => v.file === file)?.casos ?? [];
      for (const entry of entries) {
        const sigue = casos.some(
          (caso) => caso.parent === entry.parent && blocksOf(caso.selector).has(entry.block)
        );
        if (!sigue) faltan.push(`${file}  ${entry.parent} { .${entry.block}… }`);
      }
    }
    expect(faltan).toEqual([]);
  });

  it("no cuenta como anidado una regla dentro de un @media, ni un selector con &", () => {
    const css = [
      "@media (min-width: 40em) {",
      "  .kapi-otra { color: red; }",
      "}",
      ".kapi-padre { color: blue; & .kapi-padre__hijo { color: green; } }",
      // Y el caso que el defecto real tenía: declaraciones del padre antes del selector del hijo,
      // que sin cortar en el último `;` quedarían pegadas al selector.
      ".kapi-padre { max-height: 10px; overflow-y: auto; .kapi-ajena { color: red; } }"
    ].join("\n");
    expect(crossBlockNesting(css)).toEqual([
      { line: 5, parent: ".kapi-padre", selector: ".kapi-ajena" }
    ]);
  });
});
