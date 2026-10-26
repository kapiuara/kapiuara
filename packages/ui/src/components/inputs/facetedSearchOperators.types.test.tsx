import { describe, expectTypeOf, it } from "vitest";
import type { KapiFacet, KapiFacetChip, KapiFacetOperator } from "./facetedSearchLogic";

describe("tipos de los operadores de KapiFacet", () => {
  it("un apply de un solo parámetro sigue compilando", () => {
    const legacy: KapiFacet = { key: "k", label: "K", kind: "flag", apply: (value: string) => void value };
    expectTypeOf(legacy.apply).toBeFunction();
  });

  it("apply recibe el operador como segundo parámetro", () => {
    expectTypeOf<KapiFacet["apply"]>().parameters.toEqualTypeOf<
      [value: string, operator: KapiFacetOperator]
    >();
  });

  it("operators y operator son opcionales y sólo aceptan operadores conocidos", () => {
    const ok: KapiFacet = { key: "k", label: "K", kind: "date", operators: ["gte", "lte"], apply: () => {} };
    expectTypeOf(ok.operators).toEqualTypeOf<ReadonlyArray<KapiFacetOperator> | undefined>();
    // @ts-expect-error — "between" queda afuera a propósito
    const bad: KapiFacet = { key: "k", label: "K", kind: "date", operators: ["between"], apply: () => {} };
    void bad;
    expectTypeOf<KapiFacetChip["operator"]>().toEqualTypeOf<KapiFacetOperator | undefined>();
  });
});
