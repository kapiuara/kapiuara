import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Hijos directos del contenido de la cáscara que no se aplastan.
 *
 * El defecto. `.kapi-content` es una columna flex con alto definido que scrollea. Cuando el
 * contenido es más alto que la ventana, flex reparte el espacio que falta entre los hijos que pueden
 * encogerse (`flex-shrink: 1` es el default), y pueden encogerse por debajo de su contenido los que
 * no tienen mínimo automático: los contenedores con scroll o recorte (`overflow` distinto de
 * `visible`), los que traen `min-height: 0` y los que tienen un alto explícito sin contenido. Medido
 * en Chrome a 1280×800, como hijo directo y con contenido que desborda: `KapiTabs` 40 → 8 px,
 * `KapiAccordion` 145 → 2, `KapiCard` 667 → 36 (el contenido se salía de la tarjeta y pisaba a la
 * siguiente), `KapiTable card` 277 → 16, `KapiInputGroup` 40 → 2, `KapiFileViewer` 216 → 2,
 * `KapiTree virtual` 200 → 0, `KapiTruncate` 22 → 0, `KapiSkeleton` 14 → 0, `KapiDivider` 1 → 0,
 * `KapiInput` 40 → 20, `KapiNotificationBell` 44 → 20 y el centinela de `KapiPageHeader` 1 → 0.
 * El demo no lo mostraba porque envuelve cada página en un `.kapi-stack`, que es un solo hijo.
 *
 * El arreglo va componente por componente y NO con un `.kapi-content > * { flex-shrink: 0 }`: los
 * hijos pensados para llenar el alto que queda y encogerse (`KapiTable fill`, `KapiScrollArea`,
 * `KapiChatThread`, cualquier `flex: 1; min-height: 0` de la app) tienen que seguir encogiéndose, y
 * un hijo propio de la app con scroll interno puede depender de ese encogimiento.
 *
 * La forma es `:where(.kapi .kapi-content > .kapi-x) { flex-shrink: 0 }`, en la hoja que importa el
 * componente. `:where()` da especificidad CERO a propósito: cualquier regla que fije `flex` o
 * `flex-shrink` en ese elemento —un `flex: 1` de la app para que llene, en una clase o en `style`—
 * sigue ganando, así que el componente que la app puso a llenar se sigue encogiendo. Sólo
 * `.kapi-sk` va en la base y sin `:where()`: `KapiSkeleton` no tiene hoja propia.
 *
 * jsdom no hace layout, así que esto fija la regla en el CSS; el efecto se midió en Chrome.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Hoja → hijos directos de `.kapi-content` que conservan su alto. Cambiarla es una decisión. */
const KEEPS_HEIGHT: Record<string, string[]> = {
  "components/data/KapiTable.css": [".kapi-table-shell--card:not(.kapi-table-shell--fill)"],
  "components/display/KapiFileViewer.css": [".kapi-file-viewer"],
  "components/display/KapiTruncate.css": [".kapi-truncate"],
  "components/inputs/KapiInputGroup.css": [".kapi-inputgroup"],
  "components/inputs/KapiInput.css": [".kapi-input"],
  "components/layout/KapiCard.css": [".kapi-panelcard"],
  "components/layout/KapiDivider.css": [".kapi-divider"],
  "components/layout/KapiNotificationBell.css": [".kapi-bell"],
  "components/layout/KapiNotificationList.css": [".kapi-notiflist"],
  "components/layout/KapiPageHeader.css": [".kapi-pageheader", ".kapi-pageheader__sentinel"],
  "components/navigation/contentShrink.css": [".kapi-accordion", ".kapi-tabs", ".kapi-tree--virtual"],
  "styles/kapi.css": [".kapi-sk"]
};

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );
const sheets = walk(SRC)
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({
    file: relative(SRC, f).split(sep).join("/"),
    css: readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
  }));

/** Combinador de hijo directo del contenido; lo que sigue es el componente. */
const CHILD = ".kapi-content > ";

/** Lo que sigue a `.kapi-content > ` hasta el cierre de su paréntesis o el fin del selector. */
const childAfter = (text: string): string => {
  let depth = 0;
  let out = "";
  for (const ch of text) {
    if (ch === "(") depth++;
    if (ch === ")" && depth-- === 0) break;
    if (depth === 0 && (ch === "," || ch === "{")) break;
    out += ch;
  }
  return out.trim();
};

/** Hijos directos de `.kapi-content` a los que una hoja les fija `flex-shrink: 0`. */
const keptChildren = (css: string): string[] =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /flex-shrink:\s*0\s*(;|$)/.test(body!.trim()))
    .flatMap(([, prelude]) => prelude!.split(CHILD).slice(1).map(childAfter))
    .sort();

describe("hijos directos de .kapi-content", () => {
  it("los componentes que se aplastaban fijan flex-shrink: 0 ahí, en la hoja que importa cada uno", () => {
    const found = Object.fromEntries(
      sheets.map(({ file, css }) => [file, keptChildren(css)] as const).filter(([, kept]) => kept.length)
    );
    expect(found).toEqual(KEEPS_HEIGHT);
  });

  it("fuera de la base van con :where(), para que un flex de la app siga ganando", () => {
    const withoutWhere = sheets
      .filter(({ file }) => !file.startsWith("styles/"))
      .flatMap(({ file, css }) =>
        css
          .split(CHILD)
          .slice(0, -1)
          .filter((before) => !before.endsWith(":where(.kapi "))
          .map(() => file)
      );
    expect(withoutWhere).toEqual([]);
  });

  it("no hay una regla general sobre todos los hijos (los que llenan tienen que poder encogerse)", () => {
    const blanket = sheets.filter(({ css }) => /\.kapi-content\s*>\s*\*/.test(css)).map(({ file }) => file);
    expect(blanket).toEqual([]);
  });
});

describe("KapiCard dentro de una pila (`KapiStack`, también `fill`)", () => {
  it("conserva su alto: con `min-height: 0` una pila `fill` la encogía en el celular", () => {
    const css = sheets.find((s) => s.file === "components/layout/KapiCard.css")?.css ?? "";
    expect(css).toMatch(/:where\(\.kapi \.kapi-stackx > \.kapi-panelcard\)\s*\{\s*flex-shrink:\s*0;?\s*\}/);
  });
});

describe("KapiPageHeader dentro de una pila", () => {
  it("ni la cabecera ni su centinela se comprimen: el contenido saltaba al achicarse", () => {
    const css = sheets.find((s) => s.file === "components/layout/KapiPageHeader.css")?.css ?? "";
    for (const part of ["", "__sentinel"])
      expect(css).toContain(`:where(.kapi .kapi-stackx > .kapi-pageheader${part})`);
  });
});
