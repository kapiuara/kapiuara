import { describe, expectTypeOf, it } from "vitest";
import { KapiRepeater, type KapiRepeaterRowContext } from "./KapiRepeater";

type Line = { account: string; amount: number };

describe("KapiRepeater types", () => {
  it("infers the row from `value` and types `update` as a patch of it", () => {
    <KapiRepeater
      value={[{ account: "1.1", amount: 1 }]}
      createRow={() => ({ account: "", amount: 0 })}
      onChange={(rows) => expectTypeOf(rows).toEqualTypeOf<Line[]>()}
      renderRow={(row, context) => {
        expectTypeOf(row).toEqualTypeOf<Line>();
        expectTypeOf(context).toEqualTypeOf<KapiRepeaterRowContext<Line>>();
        context.update({ amount: 2 });
        // @ts-expect-error `total` is not a key of the row
        context.update({ total: 2 });
        return null;
      }}
    />;
  });

  it("infers the row from `createRow` when it starts empty", () => {
    <KapiRepeater
      createRow={(): Line => ({ account: "", amount: 0 })}
      renderRow={(row) => {
        expectTypeOf(row).toEqualTypeOf<Line>();
        return null;
      }}
    />;
  });

  it("rejects a `createRow` of another shape", () => {
    <KapiRepeater<Line>
      value={[]}
      // @ts-expect-error `amount` must be a number
      createRow={() => ({ account: "", amount: "0" })}
      renderRow={() => null}
    />;
  });

  it("`footer` as a function receives the rows", () => {
    <KapiRepeater<Line>
      createRow={() => ({ account: "", amount: 0 })}
      renderRow={() => null}
      footer={(rows) => {
        expectTypeOf(rows).toEqualTypeOf<readonly Line[]>();
        return null;
      }}
    />;
  });
});
