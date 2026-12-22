import { describe, expect, it } from "vitest";
import { parseStored, readStored, serializeStored, type StoredReadOptions } from "./persistentStateLogic";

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

describe("readStored: envelope decision", () => {
  const read = <T>(raw: string | null, options: Partial<StoredReadOptions<T>> = {}) =>
    readStored<T>(raw, { version: 1, now: 10_000, ...options });

  it("reports an empty key without a discard", () => {
    expect(read(null)).toEqual({ status: "empty" });
  });

  it("writes today's envelope, byte for byte, when no timestamp is given", () => {
    expect(serializeStored({ a: 1 }, 1)).toBe('{"v":1,"data":{"a":1}}');
    expect(serializeStored("x", 1, undefined)).toBe('{"v":1,"data":"x"}');
  });

  it("adds the timestamp only when asked", () => {
    expect(serializeStored({ a: 1 }, 1, 5000)).toBe('{"v":1,"data":{"a":1},"t":5000}');
  });

  it("reads a value and its timestamp", () => {
    expect(read(serializeStored("x", 1, 9000), { maxAge: 5000 })).toEqual({
      status: "ok",
      data: "x",
      savedAt: 9000
    });
  });

  it("discards a value older than maxAge and keeps one exactly at the limit", () => {
    expect(read(serializeStored("x", 1, 4999), { maxAge: 5000 })).toEqual({
      status: "discard",
      reason: "expired"
    });
    expect(read(serializeStored("x", 1, 5000), { maxAge: 5000 })).toMatchObject({ status: "ok" });
  });

  it("ignores the timestamp when maxAge is not set", () => {
    expect(read(serializeStored("x", 1, 1))).toEqual({ status: "ok", data: "x", savedAt: 1 });
  });

  it("keeps a value from the old format (no timestamp) even with maxAge", () => {
    expect(read('{"v":1,"data":"old"}', { maxAge: 5000 })).toEqual({
      status: "ok",
      data: "old",
      savedAt: null
    });
    // A timestamp that is not a finite number counts as no timestamp.
    expect(read('{"v":1,"data":"old","t":"ayer"}', { maxAge: 5000 })).toMatchObject({ savedAt: null });
  });

  it("discards a different version, string or number", () => {
    expect(read(serializeStored("x", 1), { version: 2 })).toEqual({ status: "discard", reason: "version" });
    expect(read(serializeStored("x", "2026-a"), { version: "2026-b" })).toEqual({
      status: "discard",
      reason: "version"
    });
    expect(read(serializeStored("x", "2026-a"), { version: "2026-a" })).toMatchObject({ status: "ok" });
    // Strict: the number 1 and the text "1" are different fingerprints.
    expect(read(serializeStored("x", 1), { version: "1" })).toEqual({ status: "discard", reason: "version" });
  });

  it("discards a value that fails validation and never returns it", () => {
    const isText = (value: unknown): value is string => typeof value === "string";
    expect(read<string>(serializeStored(42, 1), { validate: isText })).toEqual({
      status: "discard",
      reason: "invalid"
    });
    expect(read<string>(serializeStored("ok", 1), { validate: isText })).toMatchObject({ data: "ok" });
  });

  it("discards corrupt JSON and a wrong shape as `parse`", () => {
    for (const raw of ["{no json", "123", "null", '"text"', '{"data":1}', '{"v":1}', "[]"]) {
      expect(read(raw)).toEqual({ status: "discard", reason: "parse" });
    }
  });

  it("checks in order: parse, version, expired, invalid", () => {
    const never = (value: unknown): value is string => value === "never";
    const stale = serializeStored("x", 1, 0);
    expect(read<string>(stale, { version: 2, maxAge: 1, validate: never })).toMatchObject({
      reason: "version"
    });
    expect(read<string>(stale, { maxAge: 1, validate: never })).toMatchObject({ reason: "expired" });
    expect(read<string>(stale, { validate: never })).toMatchObject({ reason: "invalid" });
  });
});
