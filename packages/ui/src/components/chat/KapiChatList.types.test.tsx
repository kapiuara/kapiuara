import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiChatList, type KapiChatConversation, type KapiChatListProps } from "./KapiChatList";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.

type ChatId = "ana" | "bruno";
const TYPED: KapiChatConversation<ChatId>[] = [
  { id: "ana", name: "Ana" },
  { id: "bruno", name: "Bruno" }
];

describe("KapiChatList · tipos", () => {
  it("infiere Id de los ítems sin escribir el argumento de tipo", () => {
    // Sin `<ChatId>`: el consumidor nunca debe escribir el argumento de tipo a mano.
    const ok = (
      <KapiChatList
        items={TYPED}
        activeId="ana"
        onSelect={(id) => {
          expectTypeOf(id).toEqualTypeOf<ChatId>();
        }}
      />
    );
    expect(ok).toBeTruthy();
  });

  it("con ítems de ids string, onSelect recibe string", () => {
    const items: KapiChatConversation[] = [{ id: "a", name: "A" }];
    const ok = (
      <KapiChatList items={items} activeId={null} onSelect={(id) => expectTypeOf(id).toBeString()} />
    );
    expect(ok).toBeTruthy();
  });

  it("activeId no ancla la inferencia a su literal", () => {
    // Sin `NoInfer`, un `activeId` literal sumaba un candidato a `Id` y aceptaba un id que no existe.
    // @ts-expect-error "zoe" no es uno de los ids de los ítems.
    const bad = <KapiChatList items={TYPED} activeId="zoe" />;
    expect(bad).toBeTruthy();
  });

  it("rechaza un activeId de otro tipo", () => {
    // @ts-expect-error el id es texto, no un número.
    const bad = <KapiChatList items={TYPED} activeId={7} />;
    expect(bad).toBeTruthy();
  });

  it("los campos opcionales aceptan undefined", () => {
    type Item = KapiChatConversation;
    expectTypeOf<Item["unread"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Item["disabled"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<KapiChatListProps["onSelect"]>().toEqualTypeOf<((id: string) => void) | undefined>();
  });
});
