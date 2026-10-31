import { describe, expect, it } from "vitest";
import { CHAT_ME, CHAT_NOW } from "./data";
import { conversationItems, initialChatState, listTime, selectConversation, sendMessage } from "./store";

// Reglas del store del demo de Chat (sin DOM): abrir marca como leído, enviar agrega al final y la hora es fija.
describe("store de Chat", () => {
  it("arranca en la primera conversación con los no leídos de la semilla", () => {
    const s = initialChatState();
    expect(s.activeId).toBe("lucia");
    expect(s.unread).toEqual({ lucia: 0, evaluación: 128, martin: 2, rrhh: 1 });
    expect(s.sent).toBe(0);
  });

  it("abrir una conversación la activa y la marca como leída", () => {
    const next = selectConversation(initialChatState(), "evaluación");
    expect(next.activeId).toBe("evaluación");
    expect(next.unread.evaluación).toBe(0);
    expect(next.unread.martin).toBe(2);
  });

  it("un id que no existe no cambia nada", () => {
    const s = initialChatState();
    expect(selectConversation(s, "nadie")).toBe(s);
    expect(sendMessage(s, "nadie", "hola")).toBe(s);
  });

  it("enviar agrega un mensaje propio al final, recortado, con estado y hora fija", () => {
    const s = initialChatState();
    const next = sendMessage(s, "lucia", "  Ya lo envié  ");
    const last = next.messages.lucia?.at(-1);
    expect(next.sent).toBe(1);
    expect(last).toMatchObject({ authorId: CHAT_ME, text: "Ya lo envié", status: "sent" });
    expect(last?.at.getTime()).toBe(CHAT_NOW.getTime() + 60_000);
    expect(next.messages.lucia).toHaveLength((s.messages.lucia?.length ?? 0) + 1);
    // No muta el estado anterior ni las otras conversaciones.
    expect(s.messages.lucia?.at(-1)?.text).not.toBe("Ya lo envié");
    expect(next.messages.evaluación).toBe(s.messages.evaluación);
  });

  it("cada envío avanza un minuto y tiene un id propio", () => {
    const a = sendMessage(initialChatState(), "lucia", "uno");
    const b = sendMessage(a, "lucia", "dos");
    const [m1, m2] = b.messages.lucia?.slice(-2) ?? [];
    expect(m1?.id).not.toBe(m2?.id);
    expect((m2?.at.getTime() ?? 0) - (m1?.at.getTime() ?? 0)).toBe(60_000);
  });

  it("un texto vacío o de espacios no envía", () => {
    const s = initialChatState();
    expect(sendMessage(s, "lucia", "   ")).toBe(s);
  });

  it("la hora de la lista: hoy HH:MM, antes la etiqueta del día con inicial mayúscula", () => {
    expect(listTime(new Date(2026, 9, 21, 8, 5))).toBe("08:05");
    expect(listTime(new Date(2026, 9, 20, 11, 0))).toBe("Ayer");
    expect(listTime(new Date(2026, 9, 19, 15, 0))).toBe("Lunes");
  });

  it("los ítems de la lista salen del último mensaje y de los no leídos", () => {
    const items = conversationItems(sendMessage(initialChatState(), "lucia", "Hola"));
    const lucia = items.find((i) => i.id === "lucia");
    expect(lucia).toMatchObject({ preview: "Tú: Hola", time: "12:01", unread: 0 });
    expect(items.find((i) => i.id === "martin")).toMatchObject({
      preview: "Perfecto, gracias.",
      time: "Ayer",
      unread: 2
    });
  });
});
