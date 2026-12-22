import { createRef } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiNumberInput } from "./KapiNumberInput";

// Type test: checked by `pnpm typecheck`. A `@ts-expect-error` fails the build when the error it
// expects stops existing. The elements are never mounted.

describe("KapiNumberInput: the value is number | null", () => {
  it("onChange receives number | null, and value / defaultValue accept null", () => {
    const el = (
      <>
        <KapiNumberInput
          aria-label="n"
          value={null}
          onChange={(v) => {
            expectTypeOf(v).toEqualTypeOf<number | null>();
          }}
        />
        <KapiNumberInput aria-label="n" defaultValue={null} ref={createRef<HTMLInputElement>()} prefix="$" />
      </>
    );
    expect(el).toBeTruthy();
  });

  it("rejects a text value, a handler that only takes numbers and the props that make no sense here", () => {
    const onlyNumbers = (n: number) => n;
    const el = (
      <>
        {/* @ts-expect-error the value is a number, not its text */}
        <KapiNumberInput aria-label="n" value="1000" />
        {/* @ts-expect-error onChange may receive null */}
        <KapiNumberInput aria-label="n" onChange={onlyNumbers} />
        {/* @ts-expect-error it is always a text field */}
        <KapiNumberInput aria-label="n" type="number" />
        {/* @ts-expect-error no multiline amount */}
        <KapiNumberInput aria-label="n" multiline />
      </>
    );
    expect(el).toBeTruthy();
  });
});
