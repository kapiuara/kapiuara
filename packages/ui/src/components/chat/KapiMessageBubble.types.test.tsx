import { describe, expect, expectTypeOf, it } from "vitest";
import type { KapiChatGrouping, KapiChatStatus } from "./chatLogic";
import { KapiMessageBubble, type KapiMessageBubbleProps } from "./KapiMessageBubble";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
describe("KapiMessageBubble · tipos", () => {
  it("grouping y status vienen de la lógica del chat; children es requerido", () => {
    expectTypeOf<KapiMessageBubbleProps["grouping"]>().toEqualTypeOf<KapiChatGrouping | undefined>();
    expectTypeOf<KapiMessageBubbleProps["status"]>().toEqualTypeOf<KapiChatStatus | undefined>();
    const ok = <KapiMessageBubble status="read">Hola</KapiMessageBubble>;
    // @ts-expect-error `status` debe ser un estado de entrega.
    const badStatus = <KapiMessageBubble status="visto">Hola</KapiMessageBubble>;
    // @ts-expect-error `grouping` debe ser una posición de la corrida.
    const badGrouping = <KapiMessageBubble grouping="solo">Hola</KapiMessageBubble>;
    // @ts-expect-error `children` es requerido.
    const noChildren = <KapiMessageBubble />;
    expect([ok, badStatus, badGrouping, noChildren]).toHaveLength(4);
  });

  it("labels es parcial y `title` no existe como prop", () => {
    const ok = <KapiMessageBubble labels={{ read: "Seen" }}>Hi</KapiMessageBubble>;
    const bad = (
      // @ts-expect-error una clave de labels es texto.
      <KapiMessageBubble labels={{ read: 1 }}>Hi</KapiMessageBubble>
    );
    expect([ok, bad]).toHaveLength(2);
    expectTypeOf<KapiMessageBubbleProps>().not.toHaveProperty("title");
  });
});
