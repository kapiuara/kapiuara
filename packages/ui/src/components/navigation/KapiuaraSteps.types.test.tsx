import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiuaraSteps, type KapiuaraStepsProps } from "./KapiuaraSteps";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiuaraSteps · tipos", () => {
  it("infiere Id de steps y acota current", () => {
    const steps = [
      { id: "inicio" as const, label: "Iniciado" },
      { id: "cierre" as const, label: "Cerrado" }
    ];
    const ok = <KapiuaraSteps steps={steps} current="cierre" />;
    // @ts-expect-error `current` debe ser un id de `steps`.
    const bad = <KapiuaraSteps steps={steps} current="otro" />;
    expectTypeOf<KapiuaraStepsProps<"a">["current"]>().toEqualTypeOf<"a" | undefined>();
    expect([ok, bad]).toHaveLength(2);
  });
});
