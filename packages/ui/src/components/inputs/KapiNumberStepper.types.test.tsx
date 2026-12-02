import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiNumberStepper } from "./KapiNumberStepper";

// Test de tipos: lo verifica `pnpm typecheck`. Los `@ts-expect-error` fallan la compilación si el
// error que esperan deja de existir. Los elementos no se montan.

describe("KapiNumberStepper: el tipo de onChange depende de allowEmpty", () => {
  it("sin allowEmpty, onChange recibe number (un handler `(n: number) => void` sigue sirviendo)", () => {
    const soloNumeros = (n: number) => n;
    const el = (
      <>
        <KapiNumberStepper
          aria-label="n"
          onChange={(v) => {
            expectTypeOf(v).toEqualTypeOf<number>();
          }}
        />
        <KapiNumberStepper aria-label="n" onChange={soloNumeros} />
      </>
    );
    expect(el).toBeTruthy();
  });

  it("con allowEmpty, onChange recibe number | null y value acepta null", () => {
    const el = (
      <KapiNumberStepper
        aria-label="n"
        allowEmpty
        value={null}
        onChange={(v) => {
          expectTypeOf(v).toEqualTypeOf<number | null>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });

  it("sin allowEmpty, value no acepta null ni un handler que sólo acepta number recibe null", () => {
    const soloNumeros = (n: number) => n;
    const el = (
      <>
        {/* @ts-expect-error: null sólo con allowEmpty */}
        <KapiNumberStepper aria-label="n" value={null} />
        {/* @ts-expect-error: con allowEmpty el handler tiene que aceptar null */}
        <KapiNumberStepper aria-label="n" allowEmpty onChange={soloNumeros} />
      </>
    );
    expect(el).toBeTruthy();
  });
});
