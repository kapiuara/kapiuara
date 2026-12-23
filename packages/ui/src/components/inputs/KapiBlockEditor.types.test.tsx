import { describe, expectTypeOf, it } from "vitest";
import { KapiBlockEditor, type KapiBlockTypes } from "./KapiBlockEditor";

type Block = { id: string; type: "text"; text: string } | { id: string; type: "size"; size: number };
const blocks: Block[] = [];

describe("KapiBlockEditor types", () => {
  it("infers the block from value, and each type sees only its own", () => {
    void (
      <KapiBlockEditor
        value={blocks}
        onChange={(next) => expectTypeOf(next).toEqualTypeOf<Block[]>()}
        types={{
          text: {
            label: "Texto",
            create: () => ({ text: "" }),
            render: (block, { update }) => {
              expectTypeOf(block.text).toEqualTypeOf<string>();
              update({ text: "a" });
              // @ts-expect-error a field of another type
              update({ size: 1 });
              // @ts-expect-error the id is not for the app to change
              update({ id: "x" });
              return null;
            }
          },
          size: {
            label: "Alto",
            // @ts-expect-error size is a number
            create: () => ({ size: "1" }),
            summary: ({ size }) => `${size}`
          }
        }}
      />
    );
  });

  it("asks for every type of the union", () => {
    // @ts-expect-error "size" is missing
    const types: KapiBlockTypes<Block> = { text: { label: "Texto" } };
    void types;
  });

  it("works with one shape for all the types, and with an open list of types", () => {
    type Same = { id: string; type: "a" | "b"; text: string };
    const same: KapiBlockTypes<Same> = {
      a: { label: "A", summary: ({ text }) => text },
      b: { label: "B", create: () => ({ text: "" }) }
    };
    type Open = { id: string; type: string; data: number };
    const open: KapiBlockTypes<Open> = { any: { label: "A", create: () => ({ data: 1 }) } };
    void [same, open];
  });
});
