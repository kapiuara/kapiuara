import { useState } from "react";
import { describe, expectTypeOf, it } from "vitest";
import { KapiScale } from "./KapiScale";

describe("KapiScale types", () => {
  it("a numeric range accepts a number state setter", () => {
    const Numeric = () => {
      const [value, setValue] = useState<number | null>(null);
      return <KapiScale min={0} max={10} value={value} onChange={setValue} />;
    };
    expectTypeOf(Numeric).toBeFunction();
  });

  it("infers the value type from the points", () => {
    <KapiScale
      points={[{ value: "a" }, { value: "b" }]}
      onChange={(v) => {
        expectTypeOf(v).toEqualTypeOf<"a" | "b">();
      }}
    />;
    // @ts-expect-error -- "c" is not one of the points
    <KapiScale points={[{ value: "a" }, { value: "b" }]} defaultValue="c" />;
  });
});
