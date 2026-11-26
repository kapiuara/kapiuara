import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiChatDivider, type KapiChatDividerProps, type KapiChatDividerVariant } from "./KapiChatDivider";
import { KapiChatThread, type KapiChatThreadProps } from "./KapiChatThread";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiChatThread · tipos", () => {
  it("children es requerido y las props opcionales aceptan undefined", () => {
    expectTypeOf<KapiChatThreadProps["unseen"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<KapiChatThreadProps["followKey"]>().toEqualTypeOf<string | number | undefined>();
    expectTypeOf<KapiChatThreadProps["onAtBottomChange"]>().toEqualTypeOf<
      ((atBottom: boolean) => void) | undefined
    >();
    const ok = (
      <KapiChatThread unseen={2} followKey="a" onAtBottomChange={(atBottom) => void atBottom}>
        <span />
      </KapiChatThread>
    );
    // @ts-expect-error `children` es requerido.
    const noChildren = <KapiChatThread />;
    const badUnseen = (
      // @ts-expect-error `unseen` es un número.
      <KapiChatThread unseen="2">
        <span />
      </KapiChatThread>
    );
    expect([ok, noChildren, badUnseen]).toHaveLength(3);
  });

  it("labels es parcial y sus claves son texto", () => {
    const ok = (
      <KapiChatThread labels={{ unseen: "New" }}>
        <span />
      </KapiChatThread>
    );
    const bad = (
      // @ts-expect-error una clave de labels es texto.
      <KapiChatThread labels={{ unseen: 1 }}>
        <span />
      </KapiChatThread>
    );
    expect([ok, bad]).toHaveLength(2);
  });
});

describe("KapiChatDivider · tipos", () => {
  it("variant es 'day' | 'unread' y children es requerido", () => {
    expectTypeOf<KapiChatDividerProps["variant"]>().toEqualTypeOf<KapiChatDividerVariant | undefined>();
    expectTypeOf<KapiChatDividerVariant>().toEqualTypeOf<"day" | "unread">();
    const ok = <KapiChatDivider variant="unread">Hoy</KapiChatDivider>;
    // @ts-expect-error `variant` debe ser un tipo de separador.
    const badTone = <KapiChatDivider variant="week">Hoy</KapiChatDivider>;
    // @ts-expect-error `children` es requerido.
    const noChildren = <KapiChatDivider />;
    expect([ok, badTone, noChildren]).toHaveLength(3);
  });
});
