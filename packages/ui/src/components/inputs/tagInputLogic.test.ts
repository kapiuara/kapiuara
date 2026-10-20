import { describe, expect, it } from "vitest";
import { addTags, hasSeparator, removeTagAt, splitDraft, splitTags, spliceText } from "./tagInputLogic";

describe("splitTags", () => {
  it("splits on commas and newlines, trims and drops empty parts", () => {
    expect(splitTags(" a@x.com, b@x.com ,\n c@x.com\r\n,, ")).toEqual(["a@x.com", "b@x.com", "c@x.com"]);
    expect(splitTags("   ")).toEqual([]);
    expect(splitTags("solo")).toEqual(["solo"]);
  });
});

describe("hasSeparator", () => {
  it("detects a comma or a line break", () => {
    expect(hasSeparator("a,b")).toBe(true);
    expect(hasSeparator("a\nb")).toBe(true);
    expect(hasSeparator("a b")).toBe(false);
  });
});

describe("splitDraft", () => {
  it("returns the finished parts and keeps the text after the last separator as the draft", () => {
    expect(splitDraft("abc,")).toEqual({ complete: ["abc"], tail: "" });
    expect(splitDraft("a, b, ca")).toEqual({ complete: ["a", "b"], tail: "ca" });
    expect(splitDraft("abc")).toEqual({ complete: [], tail: "abc" });
    expect(splitDraft(",")).toEqual({ complete: [], tail: "" });
  });
});

describe("spliceText", () => {
  it("replaces the selected range with the inserted text", () => {
    expect(spliceText("hola", 2, 2, "XY")).toBe("hoXYla");
    expect(spliceText("hola", 0, 4, "chau")).toBe("chau");
  });
});

describe("addTags", () => {
  it("appends valid candidates without mutating", () => {
    const start = ["a"];
    expect(addTags(start, ["b", "c"])).toEqual({ values: ["a", "b", "c"], rejected: [] });
    expect(start).toEqual(["a"]);
  });

  it("rejects duplicates ignoring case by default, also within the same batch", () => {
    expect(addTags(["Ana"], ["ana", "Beto", "beto"])).toEqual({
      values: ["Ana", "Beto"],
      rejected: [
        { tag: "ana", reason: "duplicate" },
        { tag: "beto", reason: "duplicate" }
      ]
    });
  });

  it("caseSensitive keeps different casings; allowDuplicates keeps everything", () => {
    expect(addTags(["Ana"], ["ana"], { caseSensitive: true }).values).toEqual(["Ana", "ana"]);
    expect(addTags(["Ana"], ["Ana"], { allowDuplicates: true }).values).toEqual(["Ana", "Ana"]);
  });

  it("validate returns a message for invalid tags, which are not added", () => {
    const validate = (t: string) => (t.includes("@") ? null : "Correo inválido");
    expect(addTags([], ["a@x.com", "nope"], { validate })).toEqual({
      values: ["a@x.com"],
      rejected: [{ tag: "nope", reason: "invalid", message: "Correo inválido" }]
    });
  });

  it("an empty validate message counts as valid (only a non-empty message rejects)", () => {
    expect(addTags([], ["x"], { validate: () => "" })).toEqual({ values: ["x"], rejected: [] });
  });

  it("maxTags stops adding once the limit is reached", () => {
    expect(addTags(["a"], ["b", "c", "d"], { maxTags: 2 })).toEqual({
      values: ["a", "b"],
      rejected: [
        { tag: "c", reason: "max" },
        { tag: "d", reason: "max" }
      ]
    });
  });

  it("trims candidates and ignores empty ones", () => {
    expect(addTags([], ["  x  ", "", "   "]).values).toEqual(["x"]);
  });
});

describe("removeTagAt", () => {
  it("removes by index without mutating; out of range is a no-op copy", () => {
    const start = ["a", "b", "c"];
    expect(removeTagAt(start, 1)).toEqual(["a", "c"]);
    expect(removeTagAt(start, -1)).toEqual(["a", "b", "c"]);
    expect(start).toEqual(["a", "b", "c"]);
  });
});
