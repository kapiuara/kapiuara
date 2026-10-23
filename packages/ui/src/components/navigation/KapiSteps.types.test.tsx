import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiSteps, type KapiStepsProps } from "./KapiSteps";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiSteps · tipos", () => {
  it("infiere Id de steps y acota current", () => {
    const steps = [
      { id: "inicio" as const, label: "Iniciado" },
      { id: "cierre" as const, label: "Cerrado" }
    ];
    const ok = <KapiSteps steps={steps} current="cierre" />;
    // @ts-expect-error `current` debe ser un id de `steps`.
    const bad = <KapiSteps steps={steps} current="otro" />;
    expectTypeOf<KapiStepsProps<"a">["current"]>().toEqualTypeOf<"a" | undefined>();
    expect([ok, bad]).toHaveLength(2);
  });
});
