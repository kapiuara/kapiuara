import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A plain table (`striped={false}`) repaints even rows with the card colour through a rule that
 * outranks the base hover and selection rules. Hovering then highlighted only odd rows. jsdom does
 * not run the cascade, so the rules are checked in the source; the effect was measured in Chrome.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(AQUI, "../components/data/KapiTable.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

/** The sheet on one line: Prettier wraps long selectors. */
const plano = css.replace(/\s+/g, " ");

const cuerpo = (selector: string): string | undefined => {
  for (const [, sel, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    if ((sel ?? "").trim().replace(/\s+/g, " ") === selector) return body;
  }
  return undefined;
};

/** Specificity as [ids, classes + pseudo-classes, elements], enough for these selectors. */
const peso = (selector: string): [number, number, number] => {
  // `:where(…)` weighs nothing; `of S` inside `:nth-child` would add S, and here S is a `:where`.
  const sinIs = selector
    .replace(/:where\((?:[^()]|\([^()]*\))*\)/g, "")
    .replace(/\(([^()]*?)\s+of\s*\)/g, "($1)")
    .replace(/:is\(([^)]*)\)/g, (_, a: string) => a.split(",")[0] ?? "");
  const clases = (sinIs.match(/\.[\w-]+|:(?!:)[\w-]+(\([^)]*\))?/g) ?? []).length;
  const elementos = sinIs.split(/[\s>+~]+/).filter((p) => /^[a-z]/.test(p)).length;
  return [0, clases, elementos];
};
const gana = (a: string, b: string) => {
  const [pa, pb] = [peso(a), peso(b)];
  return pa[1] !== pb[1] ? pa[1] > pb[1] : pa[2] >= pb[2];
};

// 2.29.1: rows are reached with `>` and the open panel (`.kapi-subrow`) is left out of the zebra and
// the hover, inside `:where()` so it adds no weight (see `components/data/KapiTable.subrowStripes.test.tsx`).
const PAR =
  ".kapi .kapi-table2.kapi-table2--plain > tbody > tr:nth-child(even of :where(:not(.kapi-subrow))) > :is(td, th)";
const HOVER =
  ".kapi .kapi-table2.kapi-table2--plain.kapi-table2--hover > tbody > tr:hover:where(:not(.kapi-subrow)) > :is(td, th)";
const SELECCION = ".kapi .kapi-table2.kapi-table2--plain > tbody > tr.is-selected > :is(td, th)";

describe("plain table: hover and selection reach every row", () => {
  it("the plain even-row rule still exists", () => {
    expect(cuerpo(PAR)).toContain("var(--kapi-card)");
  });

  it("hovering a row of a plain table paints it, and outranks the even-row rule", () => {
    expect(cuerpo(HOVER)).toContain("var(--kapi-primary-soft)");
    expect(gana(HOVER, PAR)).toBe(true);
    expect(plano.indexOf(HOVER)).toBeGreaterThan(plano.indexOf(PAR));
  });

  it("a selected row of a plain table is painted, and outranks the even-row rule", () => {
    expect(cuerpo(SELECCION)).toContain("var(--kapi-primary-soft)");
    expect(gana(SELECCION, PAR)).toBe(true);
    expect(plano.indexOf(SELECCION)).toBeGreaterThan(plano.indexOf(PAR));
  });
});
