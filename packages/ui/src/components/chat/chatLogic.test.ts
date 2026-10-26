import { describe, expect, it } from "vitest";
import { groupChatMessages, shouldFollowBottom, typingText, type KapiChatMessage } from "./chatLogic";

const ME = "me";
const at = (iso: string) => new Date(iso);
// Fechas locales (sin Z): el día se decide en hora local.
const msg = (id: string, authorId: string, iso: string): KapiChatMessage => ({ id, authorId, at: at(iso) });
const group = (
  messages: KapiChatMessage[],
  extra: { groupGapMs?: number; firstUnreadId?: string | null } = {}
) => groupChatMessages(messages, { meId: ME, ...extra });
const kinds = (entries: ReturnType<typeof group>) => entries.map((e) => e.kind);
const groupings = (entries: ReturnType<typeof group>) =>
  entries.flatMap((e) => (e.kind === "message" ? [e.grouping] : []));

describe("groupChatMessages", () => {
  it("lista vacía devuelve []", () => {
    expect(group([])).toEqual([]);
  });

  it("un mensaje solo: día + mensaje single, con key del día y del mensaje", () => {
    const m = msg("a", "ana", "2026-10-21T10:00:00");
    expect(group([m])).toEqual([
      { kind: "day", key: "2026-10-21", at: m.at },
      { kind: "message", key: "a", message: m, outgoing: false, grouping: "single" }
    ]);
  });

  it("corrida de tres del mismo autor: first / middle / last", () => {
    const e = group([
      msg("1", "ana", "2026-10-21T10:00:00"),
      msg("2", "ana", "2026-10-21T10:01:00"),
      msg("3", "ana", "2026-10-21T10:02:00")
    ]);
    expect(kinds(e)).toEqual(["day", "message", "message", "message"]);
    expect(groupings(e)).toEqual(["first", "middle", "last"]);
  });

  it("un autor distinto corta la corrida", () => {
    const e = group([
      msg("1", "ana", "2026-10-21T10:00:00"),
      msg("2", "ana", "2026-10-21T10:01:00"),
      msg("3", "bruno", "2026-10-21T10:02:00"),
      msg("4", "ana", "2026-10-21T10:03:00")
    ]);
    expect(groupings(e)).toEqual(["first", "last", "single", "single"]);
  });

  it("un hueco mayor a groupGapMs corta; igual al límite todavía agrupa", () => {
    const base = [msg("1", "ana", "2026-10-21T10:00:00"), msg("2", "ana", "2026-10-21T10:05:00")];
    expect(groupings(group(base))).toEqual(["first", "last"]);
    expect(groupings(group([base[0]!, msg("2", "ana", "2026-10-21T10:05:01")]))).toEqual([
      "single",
      "single"
    ]);
    expect(groupings(group(base, { groupGapMs: 60_000 }))).toEqual(["single", "single"]);
  });

  it("un cambio de día corta aunque sea el mismo autor y el hueco sea chico", () => {
    const e = group([msg("1", "ana", "2026-10-21T23:58:00"), msg("2", "ana", "2026-10-22T00:01:00")]);
    expect(kinds(e)).toEqual(["day", "message", "day", "message"]);
    expect(groupings(e)).toEqual(["single", "single"]);
    expect(e.filter((x) => x.kind === "day").map((x) => x.key)).toEqual(["2026-10-21", "2026-10-22"]);
  });

  it("outgoing según meId", () => {
    const e = group([msg("1", ME, "2026-10-21T10:00:00"), msg("2", "ana", "2026-10-21T10:00:30")]);
    expect(e.flatMap((x) => (x.kind === "message" ? [x.outgoing] : []))).toEqual([true, false]);
  });

  it("marcador de no leídos: cuenta solo entrantes desde el id (inclusive) hasta el final", () => {
    const e = group(
      [
        msg("1", "ana", "2026-10-21T10:00:00"),
        msg("2", "ana", "2026-10-21T10:01:00"),
        msg("3", ME, "2026-10-21T10:02:00"),
        msg("4", "ana", "2026-10-21T10:03:00")
      ],
      { firstUnreadId: "2" }
    );
    expect(e.find((x) => x.kind === "unread")).toEqual({ kind: "unread", key: "unread", count: 2 });
    expect(kinds(e)).toEqual(["day", "message", "unread", "message", "message", "message"]);
  });

  it("el marcador corta la corrida aunque sea el mismo autor", () => {
    const e = group([msg("1", "ana", "2026-10-21T10:00:00"), msg("2", "ana", "2026-10-21T10:01:00")], {
      firstUnreadId: "2"
    });
    expect(groupings(e)).toEqual(["single", "single"]);
  });

  it("firstUnreadId inexistente o null: no hay marcador", () => {
    const ms = [msg("1", "ana", "2026-10-21T10:00:00")];
    expect(kinds(group(ms, { firstUnreadId: "zzz" }))).toEqual(["day", "message"]);
    expect(kinds(group(ms, { firstUnreadId: null }))).toEqual(["day", "message"]);
  });

  it("firstUnreadId en el primer mensaje: el día va antes que el marcador", () => {
    const e = group([msg("1", "ana", "2026-10-21T10:00:00")], { firstUnreadId: "1" });
    expect(kinds(e)).toEqual(["day", "unread", "message"]);
  });
});

describe("shouldFollowBottom", () => {
  it("al fondo: sigue; arriba: no, salvo que el mensaje sea propio", () => {
    expect(shouldFollowBottom({ atBottom: true, outgoing: false })).toBe(true);
    expect(shouldFollowBottom({ atBottom: true, outgoing: true })).toBe(true);
    expect(shouldFollowBottom({ atBottom: false, outgoing: false })).toBe(false);
    expect(shouldFollowBottom({ atBottom: false, outgoing: true })).toBe(true);
  });
});

describe("typingText", () => {
  const labels = {
    one: "{name} está escribiendo…",
    many: "{count} personas están escribiendo…",
    someone: "Alguien está escribiendo…"
  };

  it("sin nombres (vacío o ausente) no hay texto", () => {
    expect(typingText([], labels)).toBeNull();
    expect(typingText(undefined, labels)).toBeNull();
  });

  it("una persona: reemplaza {name} con el nombre recortado", () => {
    expect(typingText(["Lucía"], labels)).toBe("Lucía está escribiendo…");
    expect(typingText(["  Lucía  "], labels)).toBe("Lucía está escribiendo…");
  });

  it("una persona sin nombre (vacío o sólo espacios): alguien", () => {
    expect(typingText([""], labels)).toBe("Alguien está escribiendo…");
    expect(typingText(["   "], labels)).toBe("Alguien está escribiendo…");
  });

  it("varias personas: reemplaza {count} con la cantidad", () => {
    expect(typingText(["Lucía", "Martín"], labels)).toBe("2 personas están escribiendo…");
    expect(typingText(["Lucía", "Martín", "Ana", ""], labels)).toBe("4 personas están escribiendo…");
  });

  it("reemplaza todas las apariciones y no interpreta `$` del nombre", () => {
    expect(typingText(["$& Ana"], { ...labels, one: "{name} / {name}" })).toBe("$& Ana / $& Ana");
    expect(typingText(["a", "b"], { ...labels, many: "{count}+{count}" })).toBe("2+2");
  });

  it("textos propios sin marcador se devuelven tal cual", () => {
    expect(typingText(["Ana"], { ...labels, one: "Escribiendo" })).toBe("Escribiendo");
  });
});
