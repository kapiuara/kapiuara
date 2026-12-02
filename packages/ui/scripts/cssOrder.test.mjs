import { describe, expect, it } from "vitest";
import { findOrderTies, parseRules, specificity, splitTopLevel, subjectOf, tieKey } from "./cssOrder.mjs";

const ties = (baseCss, colocatedCss) =>
  findOrderTies([{ file: "base.css", css: baseCss }], [{ file: "comp.css", css: colocatedCss }]).map(tieKey);

describe("specificity", () => {
  it("cuenta ids, clases/atributos/pseudoclases y tipos/pseudoelementos", () => {
    expect(specificity(".kapi .kapi-btn")).toEqual([0, 2, 0]);
    expect(specificity("#a .b[x] li::before")).toEqual([1, 2, 2]);
    expect(specificity(".a:hover:not(:disabled)")).toEqual([0, 3, 0]);
  });
  it(":where vale 0; :is, :not y :has valen su argumento más específico", () => {
    expect(specificity(".kapi :where(.a, .b .c)")).toEqual([0, 1, 0]);
    expect(specificity(".x:is(.a, .b .c)")).toEqual([0, 3, 0]);
    expect(specificity(".x:has(.a, .b)")).toEqual([0, 2, 0]);
  });
});

describe("splitTopLevel", () => {
  it("no corta dentro de paréntesis ni corchetes", () => {
    expect(splitTopLevel('.a:has(.b, .c), .d[x="1,2"]', (ch) => ch === ",")).toEqual([
      ".a:has(.b, .c)",
      '.d[x="1,2"]'
    ]);
  });
});

describe("parseRules", () => {
  it("resuelve el anidado (con y sin &) y suma la especificidad del padre", () => {
    const rules = parseRules(".kapi { .a { color: red; } &.b { color: blue } .c { &:hover { top: 0 } } }");
    expect(rules.map((r) => [r.selector, r.specificity])).toEqual([
      [".kapi .a", [0, 2, 0]],
      [".kapi.b", [0, 2, 0]],
      [".kapi .c:hover", [0, 3, 0]]
    ]);
  });
  it("un padre con lista cuenta como :is(lista): el máximo", () => {
    const [rule] = parseRules(".a, .b .c { .d { color: red } }");
    expect(rule.specificity).toEqual([0, 3, 0]);
  });
  it("guarda el contexto condicional y salta keyframes y comentarios", () => {
    const rules = parseRules(
      "/* .x { color: red } */ @keyframes k { from { opacity: 0 } } .kapi { @media (max-width: 560px) { .a { width: 100% } } }"
    );
    expect(rules).toHaveLength(1);
    expect(rules[0].selector).toBe(".kapi .a");
    expect(rules[0].context).toBe("@media (max-width: 560px)");
  });
  it("separa la lista de selectores por comas de afuera, no las de :has()", () => {
    const rules = parseRules(".kapi { .g:has(.a, .b), .h { color: red } }");
    expect(rules.map((r) => r.selector)).toEqual([".kapi .g:has(.a, .b)", ".kapi .h"]);
  });
  it("registra valor e importancia de cada propiedad", () => {
    const [rule] = parseRules(".a { color: red !important; padding: 0 4px }");
    expect(rule.props.get("color")).toEqual({ value: "red", important: true });
    expect(rule.props.get("padding")).toEqual({ value: "0 4px", important: false });
  });
});

describe("subjectOf", () => {
  it("toma el último compuesto, suma la raíz de un modificador BEM e ignora los paréntesis", () => {
    const subject = subjectOf(".kapi .x > .kapi-btn--ghost:not(.is-on)::before");
    expect([...subject.classes]).toEqual(["kapi-btn--ghost"]);
    expect([...subject.withRoots]).toEqual(["kapi-btn--ghost", "kapi-btn"]);
    expect(subject.pseudoElement).toBe("before");
  });
});

describe("findOrderTies", () => {
  it("el defecto del Portal: un modificador co-locado que empata con la base", () => {
    expect(
      ties(".kapi { .kapi-panelcard { padding: 16px } }", ".kapi { .kapi-panelcard--flush { padding: 0 } }")
    ).toEqual(["comp.css .kapi .kapi-panelcard--flush ~ .kapi .kapi-panelcard"]);
  });
  it("una regla en @media empata con la base sin condición", () => {
    expect(
      ties(".kapi { .a { width: 250px } }", ".kapi { @media (max-width: 560px) { .a { width: 100% } } }")
    ).toEqual(["comp.css .kapi .a ~ .kapi .a"]);
  });
  it("no empatan: más especificidad, otra propiedad, el mismo valor, un !important o atributos excluyentes", () => {
    const base = '.kapi { .a { color: red; top: 0 } .s[data-tone="info"] .n { color: blue } }';
    expect(ties(base, ".kapi { .a.a--m { color: blue } }")).toEqual([]);
    expect(ties(base, ".kapi { .a--m { width: 0 } }")).toEqual([]);
    expect(ties(base, ".kapi { .a--m { color: red } }")).toEqual([]);
    expect(ties(".kapi { .a { color: red !important } }", ".kapi { .a--m { color: blue } }")).toEqual([]);
    expect(ties(base, '.kapi { .s[data-tone="family"] .n { color: green } }')).toEqual([]);
  });
  it("no empatan: otro elemento (otra clase, otro pseudoelemento) o dos media distintas", () => {
    expect(ties(".kapi { .a { color: red } }", ".kapi { .b { color: blue } }")).toEqual([]);
    expect(ties(".kapi { .a::before { color: red } }", ".kapi { .a--m { color: blue } }")).toEqual([]);
    expect(
      ties(
        ".kapi { @media (min-width: 1px) { .a { color: red } } }",
        ".kapi { @media (max-width: 2px) { .a--m { color: blue } } }"
      )
    ).toEqual([]);
  });
  it("un selector de :has() no se confunde con el sujeto", () => {
    expect(
      ties(
        ".kapi { .kapi-inputbox--err { border-color: red } }",
        ".kapi { .g:has(.x, .kapi-inputbox--err) { border-color: blue } }"
      )
    ).toEqual([]);
  });
});
