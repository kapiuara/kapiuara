import { describe, expect, expectTypeOf, it } from "vitest";
import { groupChatMessages, type KapiChatEntry, type KapiChatMessage } from "./chatLogic";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.

type DemoMessage = KapiChatMessage & { text: string };

const MESSAGES: DemoMessage[] = [
  { id: "m1", authorId: "ana", at: new Date(2026, 0, 1, 10, 0), text: "Hola" },
  { id: "m2", authorId: "yo", at: new Date(2026, 0, 1, 10, 1), text: "Buenas" }
];

describe("groupChatMessages · tipos", () => {
  it("infiere el tipo del mensaje sin escribir los argumentos de tipo", () => {
    // Sin `<string, DemoMessage>`: el consumidor nunca debe escribir el argumento de tipo a mano.
    const entries = groupChatMessages(MESSAGES, { meId: "yo" });
    expectTypeOf(entries).toEqualTypeOf<KapiChatEntry<string, DemoMessage>[]>();
    expect(entries).toHaveLength(3); // día + los dos mensajes
  });

  it("`firstUnreadId` no ancla la inferencia a su literal", () => {
    // Antes, un literal acá fijaba `Id` en `"m2"` y peleaba con el `string` de los mensajes, así que
    // el consumidor tenía que escribir el argumento de tipo. De ahí el `NoInfer` en la opción.
    const entries = groupChatMessages(MESSAGES, { meId: "yo", firstUnreadId: "m2" });
    expectTypeOf(entries).toEqualTypeOf<KapiChatEntry<string, DemoMessage>[]>();
    expect(entries.some((e) => e.kind === "unread")).toBe(true);
  });

  it("rechaza un `firstUnreadId` que no sea del tipo del id", () => {
    // @ts-expect-error el id de los mensajes es `string`, no un número.
    const bad = groupChatMessages(MESSAGES, { meId: "yo", firstUnreadId: 7 });
    expect(bad).toBeInstanceOf(Array);
  });
});
