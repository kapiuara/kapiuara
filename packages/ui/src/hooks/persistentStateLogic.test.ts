import { describe, expect, it } from "vitest";
import { parseStored, serializeStored } from "./persistentStateLogic";

describe("persistentStateLogic", () => {
  it("hace round-trip del dato con su versión", () => {
    const raw = serializeStored({ a: 1 }, 2);
    expect(JSON.parse(raw)).toEqual({ v: 2, data: { a: 1 } });
    expect(parseStored(raw, 2, { a: 0 })).toEqual({ a: 1 });
  });

  it("devuelve fallback si no hay dato", () => {
    expect(parseStored(null, 1, "x")).toBe("x");
    expect(parseStored(undefined, 1, "x")).toBe("x");
  });

  it("devuelve fallback ante JSON malformado", () => {
    expect(parseStored("{no json", 1, [])).toEqual([]);
  });

  it("devuelve fallback si la versión no coincide", () => {
    expect(parseStored(serializeStored(5, 1), 2, 0)).toBe(0);
  });

  it("devuelve fallback ante forma incorrecta", () => {
    expect(parseStored("123", 1, "f")).toBe("f");
    expect(parseStored("null", 1, "f")).toBe("f");
    expect(parseStored('{"v":1}', 1, "f")).toBe("f");
    expect(parseStored('{"data":1}', 1, "f")).toBe("f");
  });
});
