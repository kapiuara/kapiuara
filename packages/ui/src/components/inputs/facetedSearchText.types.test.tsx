import { describe, expectTypeOf, it } from "vitest";
import type { KapiFacet, KapiFacetKind } from "./facetedSearchLogic";

describe("tipos de la faceta de texto", () => {
  it("kind acepta 'text'", () => {
    expectTypeOf<"text">().toExtend<KapiFacetKind>();
  });

  it("un apply de un solo parámetro sigue compilando con una faceta de texto", () => {
    const legacy: KapiFacet = { key: "k", label: "K", kind: "text", apply: (value: string) => void value };
    expectTypeOf(legacy.apply).toBeFunction();
  });
});
