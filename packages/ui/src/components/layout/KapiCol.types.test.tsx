import { describe, expect, expectTypeOf, it } from "vitest";
import type { KapiBreakpoint, KapiColOrder } from "./gridSpanLogic";
import { KapiCol, type KapiColProps } from "./KapiCol";
import { KapiGrid, type KapiGridProps } from "./KapiGrid";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiCol · tipos", () => {
  it("span/offset/order aceptan un valor suelto o uno por breakpoint, y undefined", () => {
    const ok = [
      <KapiCol key="1" span={6} />,
      <KapiCol key="2" span={{ xs: 6, md: 4, lg: 3, xl: 2 }} offset={{ md: 1 }} order={{ xs: "first" }} />,
      <KapiCol key="3" order="last" />
    ];
    // @ts-expect-error `span` es número: el codemod convierte el "6" de Bootstrap.
    const stringSpan = <KapiCol span="6" />;
    // @ts-expect-error `huge` no es un breakpoint.
    const badBreakpoint = <KapiCol span={{ huge: 6 }} />;
    // @ts-expect-error `order` sólo admite número, "first" o "last".
    const badOrder = <KapiCol order="middle" />;
    expect([ok, stringSpan, badBreakpoint, badOrder]).toHaveLength(4);
  });

  it("los breakpoints son seis y el order es número o extremo", () => {
    expectTypeOf<KapiBreakpoint>().toEqualTypeOf<"xs" | "sm" | "md" | "lg" | "xl" | "xxl">();
    expectTypeOf<KapiColOrder>().toEqualTypeOf<number | "first" | "last">();
    expectTypeOf<KapiColProps["offset"]>().toEqualTypeOf<
      number | Partial<Record<KapiBreakpoint, number>> | undefined
    >();
  });

  it("KapiGrid: `columns` y `breakpoints` son opcionales y aceptan undefined", () => {
    expectTypeOf<KapiGridProps["columns"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<KapiGridProps["breakpoints"]>().toEqualTypeOf<
      Partial<Record<KapiBreakpoint, number>> | undefined
    >();
    // @ts-expect-error los umbrales son px numéricos: un string sin unidad se descartaría en silencio.
    const stringBp = <KapiGrid columns={12} breakpoints={{ md: "768" }} />;
    expect(stringBp).toBeDefined();
  });

  it("KapiGrid: `viewport` es un booleano opcional", () => {
    expectTypeOf<KapiGridProps["viewport"]>().toEqualTypeOf<boolean | undefined>();
    const ok = <KapiGrid columns={12} viewport />;
    // @ts-expect-error es un booleano, no un string: el codemod emite `viewport` pelado.
    const str = <KapiGrid columns={12} viewport="viewport" />;
    expect([ok, str]).toHaveLength(2);
  });
});
