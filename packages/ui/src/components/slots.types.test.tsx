import { describe, expectTypeOf, it } from "vitest";
import {
  KapiCard,
  KapiModal,
  KapiPageHeader,
  KapiRail,
  KapiSelect,
  KapiShell,
  KapiTable,
  type KapiCardClassNames,
  type KapiClassNames,
  type KapiSlotName,
  type KapiTableClassNames
} from "../index";

/* Los tipos del override por partes: una parte mal escrita tiene que ser un error de compilación,
   no una clase que no llega a ningún lado y no avisa. Los verifica `pnpm typecheck`. */
describe("classNames: tipos", () => {
  it("las claves son exactamente las partes declaradas del componente", () => {
    expectTypeOf<KapiSlotName<"card">>().toEqualTypeOf<
      "root" | "header" | "title" | "actions" | "body" | "footer"
    >();
    expectTypeOf<keyof KapiCardClassNames>().toEqualTypeOf<KapiSlotName<"card">>();
    expectTypeOf<KapiClassNames<"table">>().toEqualTypeOf<KapiTableClassNames>();
  });

  it("cada valor es un string opcional (undefined se acepta con exactOptionalPropertyTypes)", () => {
    expectTypeOf<KapiCardClassNames["header"]>().toEqualTypeOf<string | undefined>();
  });

  it("acepta partes válidas y rechaza una que no existe", () => {
    void (
      <>
        <KapiCard classNames={{ header: "a", body: undefined }} />
        <KapiModal open onClose={() => {}} classNames={{ footer: "a" }} />
        <KapiShell classNames={{ content: "a" }} />
        <KapiRail items={[]} classNames={{ item: "a" }} />
        <KapiPageHeader title="x" classNames={{ title: "a" }} />
        <KapiSelect options={[]} classNames={{ menu: "a" }} />
        <KapiTable columns={[]} rows={[]} classNames={{ toolbar: "a" }} />
        {/* @ts-expect-error `heder` no es una parte de la card: tiene que fallar al compilar. */}
        <KapiCard classNames={{ heder: "a" }} />
        {/* @ts-expect-error `toolbar` es de la tabla, no de la card. */}
        <KapiCard classNames={{ toolbar: "a" }} />
        {/* @ts-expect-error el valor es un string, no un objeto de estilos. */}
        <KapiCard classNames={{ header: { color: "red" } }} />
      </>
    );
  });
});
