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

  it("el id de onSelect es la unión de steps, no `string` ni un evento del DOM", () => {
    const steps = [
      { id: "inicio" as const, label: "Iniciado" },
      { id: "cierre" as const, label: "Cerrado" }
    ];
    const ok = (
      <KapiSteps
        steps={steps}
        onSelect={(id) => {
          // Esto es lo que se rompe de verdad, y se rompió: `OlHTMLAttributes` ya declara un
          // `onSelect` para el evento `select` del DOM, así que sin omitirlo del tipo nativo el
          // parámetro llega como `string | SyntheticEvent<HTMLOListElement>` y el consumidor no
          // puede usar el id sin castear. Verificado mutando: sacando `"onSelect"` del `Omit`,
          // esta línea pone `tsc` en rojo.
          expectTypeOf(id).toEqualTypeOf<"inicio" | "cierre">();
        }}
      />
    );
    expectTypeOf<KapiStepsProps<"a">["onSelect"]>().toEqualTypeOf<((id: "a") => void) | undefined>();
    expect(ok).toBeTruthy();
  });

  // Nota medida, para que nadie la vuelva a escribir: un `@ts-expect-error` sobre
  // `onSelect={(id: "ajeno") => …}` sería VACUO. El `NoInfer<Id>` de `onSelect` no cambia nada
  // observable —se probó con `Id` pelado y `tsc` da exactamente el mismo error—, porque el
  // parámetro de un callback está en posición contravariante y no se suma como candidato de
  // inferencia. A `Id` lo ancla `steps`, y de ensanchar por `current` ya se ocupa su propio
  // `NoInfer`. El `NoInfer` de `onSelect` queda por consistencia, no porque algo lo pruebe.
});
