import { describe, expect, it } from "vitest";
import { readText, writeText } from "./textEditLogic";

describe("editing a text in one language", () => {
  it("keeps a plain text plain when the builder edits a single language", () => {
    expect(readText("Hola", { locale: "es" })).toBe("Hola");
    expect(writeText("Hola", "Chau", { locale: "es" })).toBe("Chau");
  });

  it("changes only the edited language of a map", () => {
    const text = { es: "Hola", en: "Hi" };
    expect(readText(text, { locale: "es" })).toBe("Hola");
    expect(writeText(text, "Chau", { locale: "es" })).toEqual({ es: "Chau", en: "Hi" });
  });

  it("edits the language entry when the locale has a region", () => {
    expect(readText({ es: "Hola" }, { locale: "es-AR" })).toBe("Hola");
    expect(writeText({ es: "Hola" }, "Chau", { locale: "es-AR" })).toEqual({ es: "Chau" });
  });

  it("shows a missing language as empty instead of another language", () => {
    expect(readText({ es: "Hola" }, { locale: "en" })).toBe("");
    expect(readText("Hola", { locale: "en", base: "es" })).toBe("");
  });

  it("turns a plain text into a map when a second language is written", () => {
    expect(writeText("Hola", "Hi", { locale: "en", base: "es" })).toEqual({ es: "Hola", en: "Hi" });
    expect(writeText("", "Hi", { locale: "en", base: "es" })).toEqual({ en: "Hi" });
    expect(writeText("Hola", "", { locale: "en", base: "es" })).toBe("Hola");
  });

  it("clearing a language removes it, and an empty map is an empty text", () => {
    expect(writeText({ es: "Hola", en: "Hi" }, "", { locale: "en" })).toEqual({ es: "Hola" });
    expect(writeText({ es: "Hola" }, "", { locale: "es" })).toBe("");
  });
});
