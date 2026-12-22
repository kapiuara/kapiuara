import { useState } from "react";
import { describe, expectTypeOf, it } from "vitest";
import { KapiSegmented, type KapiSegmentedItem } from "./KapiSegmented";

type Answer = "si" | "no";
const items: KapiSegmentedItem<Answer>[] = [
  { id: "si", label: "Sí" },
  { id: "no", label: "No" }
];

describe("KapiSegmented types", () => {
  it("a nullable state passes `value` and its setter without casts", () => {
    const Unanswered = () => {
      const [value, setValue] = useState<Answer | null>(null);
      return <KapiSegmented items={items} value={value} onChange={setValue} />;
    };
    const Inline = () => {
      const [value, setValue] = useState<"a" | "b" | null>(null);
      return (
        <KapiSegmented
          items={[
            { id: "a", label: "A" },
            { id: "b", label: "B" }
          ]}
          value={value}
          onChange={setValue}
        />
      );
    };
    expectTypeOf(Unanswered).toBeFunction();
    expectTypeOf(Inline).toBeFunction();
    <KapiSegmented items={items} defaultValue={null} />;
  });

  it("a non-null state keeps compiling, and `onChange` never receives null", () => {
    const Answered = () => {
      const [value, setValue] = useState<Answer>("si");
      return <KapiSegmented items={items} value={value} onChange={setValue} />;
    };
    expectTypeOf(Answered).toBeFunction();
    <KapiSegmented
      items={items}
      value={null}
      onChange={(id) => {
        expectTypeOf(id).toEqualTypeOf<Answer>();
      }}
    />;
    // @ts-expect-error -- "quizas" is not one of the items
    <KapiSegmented items={items} value="quizas" />;
  });
});
