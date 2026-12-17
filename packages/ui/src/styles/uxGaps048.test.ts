import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * The CSS half of the gaps the UI UX Pro Max audit found (docs/ux-guidelines/README.md, closed in
 * 0.48.0). jsdom applies no styles, so they are read from disk; the visual suite looks at them in
 * Chromium. The JS half of each gap is tested next to its component.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const leer = (...ruta: string[]) =>
  readFileSync(join(AQUI, "..", ...ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/**
 * Body of the rule whose selector list contains exactly `selector` (whitespace normalised). The
 * list is split on top-level commas only, so `:where(a, b)` stays one selector.
 */
const cuerpo = (css: string, selector: string): string | undefined => {
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const lista: string[] = [];
    let actual = "";
    let nivel = 0;
    for (const c of sel ?? "") {
      if (c === "(") nivel++;
      if (c === ")") nivel--;
      if (c === "," && nivel === 0) {
        lista.push(actual);
        actual = "";
      } else actual += c;
    }
    lista.push(actual);
    if (lista.map((s) => s.trim().replace(/\s+/g, " ")).includes(selector)) return body;
  }
  return undefined;
};
const plano = (s: string | undefined) => (s ?? "").replace(/\s+/g, "");

describe("KapiButton: a disabled button looks disabled (guidelines 31, 134)", () => {
  const css = leer("styles", "kapi.css");
  const regla = plano(cuerpo(css, '.kapi-btn:where(:disabled, [aria-disabled="true"]):not(.is-loading)'));

  it("fades and shows the not-allowed cursor, native or ARIA, but not while loading", () => {
    expect(regla).toContain("opacity:0.5");
    expect(regla).toContain("cursor:not-allowed");
  });

  it("the input group's button keeps its own disabled look, without the fade on top", () => {
    const grupo = leer("components", "inputs", "KapiInputGroup.css");
    expect(plano(cuerpo(grupo, ".kapi-inputgroup > .kapi-btn:disabled"))).toContain("opacity:1");
  });
});

describe("KapiAppFrame: the content is a focus target, not a control (guidelines 28, 102)", () => {
  it("draws no ring when the skip link or a route change focuses it", () => {
    const css = leer("components", "layout", "KapiAppFrame.css");
    expect(plano(cuerpo(css, ".kapi .kapi-frame__content:focus-visible"))).toContain("outline:none");
  });
});

describe("KapiInput: a read-only field does not look editable (guideline 62)", () => {
  it("both markups (plain and with adornments) get the soft fill and a dashed border", () => {
    const css = leer("styles", "kapi.css");
    for (const selector of [
      ".kapi-input:where([readonly])",
      ".kapi-inputbox:has(.kapi-inputbox__control[readonly])"
    ]) {
      const regla = plano(cuerpo(css, selector));
      expect(regla, selector).toContain("background:var(--kapi-soft)");
      expect(regla, selector).toContain("border-style:dashed");
    }
  });
});

describe("Long unbroken text wraps (guideline 111)", () => {
  it("the root inherits `overflow-wrap: break-word` (not `anywhere`, which would shrink table columns)", () => {
    const css = leer("styles", "kapi.css");
    const raiz = css.slice(css.indexOf(".kapi {"), css.indexOf("button {", css.indexOf(".kapi {")));
    expect(plano(raiz)).toContain("overflow-wrap:break-word");
  });
});

describe("KapiTable: row hover does not stick on touch (guideline 11)", () => {
  it("every `tr:hover` rule of the table sits inside `@media (hover: hover)`", () => {
    for (const ruta of [
      ["styles", "kapi.css"],
      ["components", "data", "KapiTable.css"]
    ] as const) {
      const css = leer(...ruta);
      for (const m of css.matchAll(/kapi-table2[^{}]*tr:hover[^{}]*\{/g)) {
        const antes = css.slice(0, m.index);
        const media = antes.lastIndexOf("@media (hover: hover)");
        // Still inside it: from the media query to the rule, exactly its own brace is open.
        const tramo = media < 0 ? "" : antes.slice(media);
        const abiertas = (tramo.match(/\{/g) ?? []).length - (tramo.match(/\}/g) ?? []).length;
        expect(abiertas, `${ruta.join("/")}: ${m[0]}`).toBe(1);
      }
    }
  });
});

describe("KapiTabs: a tab reaches the touch target with a coarse pointer (guideline 22)", () => {
  it("`.kapi-tab` is in the «grow» list of touch.css, which floors it at `--kapi-tap`", () => {
    const css = leer("styles", "touch.css");
    const crecer = css.slice(css.indexOf(":is("), css.indexOf("min-height: var(--kapi-tap)"));
    // `[,)]` y no `)`: lo que se verifica es que `.kapi-tab` ESTÉ en la lista, no que sea el
    // último de la lista. El cierre de paréntesis pasaba sólo porque daba la casualidad de que lo
    // era, así que sumar una clase después lo ponía en rojo sin que nada se hubiera roto. El
    // delimitador sigue haciendo falta para no aceptar `.kapi-tab--algo` como si fuera `.kapi-tab`.
    expect(crecer).toMatch(/\.kapi-tab\s*[,)]/);
  });
});
