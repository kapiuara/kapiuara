import { describe, expectTypeOf, it } from "vitest";
import { KapiChoiceList, type KapiChoiceOtherId } from "./KapiChoiceList";

const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
] as const;

describe("KapiChoiceList types", () => {
  it("emits Id | null in single mode", () => {
    <KapiChoiceList
      options={OPTIONS}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<"a" | "b" | KapiChoiceOtherId | null>();
      }}
    />;
  });

  it("emits Id[] in multiple mode", () => {
    <KapiChoiceList
      multiple
      options={OPTIONS}
      onChange={(value) => {
        expectTypeOf(value).toEqualTypeOf<("a" | "b" | KapiChoiceOtherId)[]>();
      }}
    />;
  });

  it("rejects a value that is not an option id", () => {
    // @ts-expect-error -- "c" is not an option id (NoInfer keeps Id anchored to options)
    <KapiChoiceList options={OPTIONS} value="c" />;
  });

  it("rejects min/max in single mode", () => {
    // @ts-expect-error -- min/max only apply with multiple
    <KapiChoiceList options={OPTIONS} max={2} />;
  });

  it("requires the image alt", () => {
    // @ts-expect-error -- alt is required
    <KapiChoiceList options={[{ id: "a", label: "A", image: { src: "a.png" } }]} />;
  });
});
