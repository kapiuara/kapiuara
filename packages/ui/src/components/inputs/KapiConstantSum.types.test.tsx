import { describe, expectTypeOf, it } from "vitest";
import { KapiConstantSum, validateConstantSum, type KapiConstantSumError } from "./KapiConstantSum";

const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
] as const;

describe("KapiConstantSum types", () => {
  it("emits a partial record keyed by the option ids", () => {
    <KapiConstantSum
      options={OPTIONS}
      total={100}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<Partial<Record<"a" | "b", number>>>();
      }}
    />;
  });

  it("accepts a partial value", () => {
    <KapiConstantSum options={OPTIONS} total={100} value={{ a: 40 }} unit="%" step={5} min={0} />;
  });

  it("rejects a key that is not an option id", () => {
    // @ts-expect-error -- "c" is not an option id (NoInfer keeps Id anchored to options)
    <KapiConstantSum options={OPTIONS} total={100} value={{ c: 40 }} />;
  });

  it("requires total", () => {
    // @ts-expect-error -- total is required
    <KapiConstantSum options={OPTIONS} />;
  });

  it("types the validation reason", () => {
    expectTypeOf(
      validateConstantSum({ value: { a: 1 }, total: 100 })
    ).toEqualTypeOf<KapiConstantSumError | null>();
  });
});
