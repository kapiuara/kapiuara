import { describe, expectTypeOf, it } from "vitest";
import { KapiRankList, rankedIds } from "./KapiRankList";

const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B", description: "Detalle" }
] as const;

describe("KapiRankList types", () => {
  it("emits the option ids, inferred from options", () => {
    <KapiRankList
      options={OPTIONS}
      onChange={(ids) => {
        expectTypeOf(ids).toEqualTypeOf<("a" | "b")[]>();
      }}
    />;
  });

  it("accepts a value made of option ids", () => {
    <KapiRankList options={OPTIONS} value={["b", "a"]} defaultValue={[]} max={1} />;
  });

  it("rejects a value that is not an option id", () => {
    // @ts-expect-error -- "c" is not an option id (NoInfer keeps Id anchored to options)
    <KapiRankList options={OPTIONS} value={["c"]} />;
  });

  it("rejects an unknown label key", () => {
    // @ts-expect-error -- "nope" is not a label of the rank list
    <KapiRankList options={OPTIONS} labels={{ nope: "x" }} />;
  });

  it("keeps the id type through rankedIds", () => {
    expectTypeOf(rankedIds(["a", "b"] as ("a" | "b")[], 1)).toEqualTypeOf<("a" | "b")[]>();
  });
});
