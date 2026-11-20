import { describe, expectTypeOf, it } from "vitest";
import type { KapiToneName } from "../tone";
import { KapiAnchor, type KapiAnchorProps } from "./KapiAnchor";
import type { KapiBoxProps } from "../layout/KapiBox";
import { KapiBox } from "../layout/KapiBox";
import { KapiText, type KapiTextProps } from "./KapiText";
import { KapiTitle, type KapiTitleProps } from "./KapiTitle";
import type { KapiTextSize } from "./textLogic";

describe("tipos de la familia de texto", () => {
  it("tone es un KapiToneName (los seis tonos más las familias de la app) y size sale de la escala de tokens", () => {
    expectTypeOf<NonNullable<KapiTextProps["tone"]>>().toEqualTypeOf<KapiToneName>();
    expectTypeOf<NonNullable<KapiTextProps["size"]>>().toEqualTypeOf<KapiTextSize>();
    expectTypeOf<NonNullable<KapiTitleProps["size"]>>().toEqualTypeOf<KapiTextSize>();
    expectTypeOf<NonNullable<KapiAnchorProps["size"]>>().toEqualTypeOf<KapiTextSize>();
  });

  it("el relleno de KapiBox sigue el tipo de KapiGap", () => {
    expectTypeOf<NonNullable<KapiBoxProps["pad"]>>().toEqualTypeOf<number | string>();
    expectTypeOf<NonNullable<KapiBoxProps["padX"]>>().toEqualTypeOf<number | string>();
  });

  it("level sólo admite 1 a 6", () => {
    expectTypeOf<NonNullable<KapiTitleProps["level"]>>().toEqualTypeOf<1 | 2 | 3 | 4 | 5 | 6>();
  });

  it("rechaza lo que no es del vocabulario (nada de style props de CSS)", () => {
    // @ts-expect-error `mt` es un style prop de Mantine: la decisión D1 los descarta.
    <KapiText mt="md" />;
    // @ts-expect-error el tono no es un color suelto.
    <KapiText tone="red" />;
    // @ts-expect-error el tamaño es un token, no un largo CSS.
    <KapiText size="13px" />;
    // @ts-expect-error `as` es una lista cerrada de elementos de texto.
    <KapiText as="table" />;
    // @ts-expect-error `pt` es un style prop: el relleno es `pad`, `padX` o `padY`.
    <KapiBox pt={8} />;
    // @ts-expect-error nivel fuera de rango.
    <KapiTitle level={7} />;
    // @ts-expect-error `underline` es una lista cerrada.
    <KapiAnchor underline="sometimes" />;
  });
});
