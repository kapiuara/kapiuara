import type { ComponentProps, JSXElementConstructor } from "react";
import { describe, expectTypeOf, it } from "vitest";
import type * as Library from "../index";

// Inventario de `ref` (S6): todo componente público del barrel (`Kapi*` que es un componente de
// función) acepta `ref` en sus props. Lo verifica `tsc --noEmit` (pnpm typecheck): si un componente
// nuevo no lo declara, `missing` deja de compilar y el error nombra al componente. A qué elemento
// llega cada `ref` en runtime lo fija `refInventory.test.tsx`.

type Lib = typeof Library;

/**
 * Componentes sin elemento propio (no aceptan `className` ni `ref`): proveedores de contexto, hosts
 * que solo montan a otros componentes y el cuerpo en fragmento del panel contextual.
 */
export type KapiNoOwnElementComponent =
  | "KapiLocaleProvider"
  | "KapiPortalRootProvider"
  | "KapiDialogHost"
  | "KapiOffcanvasStack"
  | "KapiOverlayPortal"
  | "KapiContextSections";

/** Nombres de los componentes públicos (los contextos de React se descartan por su `Provider`). */
export type KapiPublicComponent = {
  [K in keyof Lib]: K extends `Kapi${string}`
    ? Lib[K] extends { Provider: unknown }
      ? never
      : Lib[K] extends JSXElementConstructor<never>
        ? K
        : never
    : never;
}[keyof Lib];

type WithOwnElement = Exclude<KapiPublicComponent, KapiNoOwnElementComponent>;

type MissingRef = {
  [K in WithOwnElement]: "ref" extends keyof ComponentProps<Lib[K]> ? never : K;
}[WithOwnElement];

describe("inventario de ref en los componentes públicos", () => {
  it("ningún componente público deja afuera `ref`", () => {
    // Si falta en alguno, el error lista los nombres: "missing the following properties … KapiX".
    const missing: { [K in MissingRef]: K } = {};
    expectTypeOf(missing).toBeObject();
    expectTypeOf<MissingRef>().toBeNever();
  });

  it("el inventario encuentra los componentes del barrel y descarta los que no son componentes", () => {
    expectTypeOf<"KapiButton">().toExtend<WithOwnElement>();
    expectTypeOf<"KapiModal">().toExtend<WithOwnElement>();
    expectTypeOf<"KapiThemeContext">().not.toExtend<KapiPublicComponent>();
    expectTypeOf<KapiNoOwnElementComponent>().toExtend<KapiPublicComponent>();
  });
});
