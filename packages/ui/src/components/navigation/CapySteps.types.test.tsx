import { describe, expect, expectTypeOf, it } from "vitest";
import { CapySteps, type CapyStepsProps } from "./CapySteps";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("CapySteps · tipos", () => {
  it("infiere Id de steps y acota current", () => {
    const steps = [
      { id: "inicio" as const, label: "Iniciado" },
      { id: "cierre" as const, label: "Cerrado" }
    ];
    const ok = <CapySteps steps={steps} current="cierre" />;
    // @ts-expect-error `current` debe ser un id de `steps`.
    const bad = <CapySteps steps={steps} current="otro" />;
    expectTypeOf<CapyStepsProps<"a">["current"]>().toEqualTypeOf<"a" | undefined>();
    expect([ok, bad]).toHaveLength(2);
  });
});
