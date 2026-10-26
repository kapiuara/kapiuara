import { describe, expect, it } from "vitest";
import { canSubmitComment, draftAfterSubmit, isSubmitShortcut } from "./commentLogic";

describe("canSubmitComment", () => {
  it("solo con texto que no sea puro espacio", () => {
    expect(canSubmitComment("Hola")).toBe(true);
    expect(canSubmitComment("   \n ")).toBe(false);
    expect(canSubmitComment("")).toBe(false);
  });
  it("nunca si está deshabilitado o enviando", () => {
    expect(canSubmitComment("Hola", { disabled: true })).toBe(false);
    expect(canSubmitComment("Hola", { loading: true })).toBe(false);
  });
});

describe("isSubmitShortcut", () => {
  it("Ctrl+Enter o Cmd+Enter", () => {
    expect(isSubmitShortcut({ key: "Enter", ctrlKey: true, metaKey: false })).toBe(true);
    expect(isSubmitShortcut({ key: "Enter", ctrlKey: false, metaKey: true })).toBe(true);
  });
  it("Enter solo (salto de línea), otra tecla o en medio de una composición (IME) no", () => {
    expect(isSubmitShortcut({ key: "Enter", ctrlKey: false, metaKey: false })).toBe(false);
    expect(isSubmitShortcut({ key: "a", ctrlKey: true, metaKey: false })).toBe(false);
    expect(isSubmitShortcut({ key: "Enter", ctrlKey: true, metaKey: false, isComposing: true })).toBe(false);
  });
});

describe("isSubmitShortcut con modo enter", () => {
  const key = { key: "Enter", ctrlKey: false, metaKey: false };
  it("Enter solo envía", () => {
    expect(isSubmitShortcut(key, "enter")).toBe(true);
  });
  it("Shift+Enter, Ctrl+Enter y Cmd+Enter son salto de línea", () => {
    expect(isSubmitShortcut({ ...key, shiftKey: true }, "enter")).toBe(false);
    expect(isSubmitShortcut({ ...key, ctrlKey: true }, "enter")).toBe(false);
    expect(isSubmitShortcut({ ...key, metaKey: true }, "enter")).toBe(false);
  });
  it("otra tecla o composición (IME) no envían; el modo explícito modifier = el default", () => {
    expect(isSubmitShortcut({ ...key, key: "a" }, "enter")).toBe(false);
    expect(isSubmitShortcut({ ...key, isComposing: true }, "enter")).toBe(false);
    expect(isSubmitShortcut({ ...key, ctrlKey: true }, "modifier")).toBe(true);
    expect(isSubmitShortcut(key, "modifier")).toBe(false);
  });
});

describe("draftAfterSubmit", () => {
  it("quita lo enviado del principio, conserva lo escrito después y deja intacto un borrador distinto", () => {
    expect(draftAfterSubmit("Hola", "Hola")).toBe("");
    expect(draftAfterSubmit("  Hola  ", "Hola")).toBe("");
    expect(draftAfterSubmit("Hola y más", "Hola")).toBe("y más");
    expect(draftAfterSubmit("Otra cosa", "Hola")).toBe("Otra cosa");
    expect(draftAfterSubmit("Holanda", "Hola")).toBe("Holanda");
    expect(draftAfterSubmit("Hola, y más", "Hola")).toBe(", y más");
    expect(draftAfterSubmit("Hola\nsegunda línea", "Hola")).toBe("segunda línea");
    expect(draftAfterSubmit("¿Listo? sí", "¿Listo?")).toBe("sí");
  });
});
