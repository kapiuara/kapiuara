import { describe, expect, it } from "vitest";
import {
  buildContrastReport,
  CONTRAST_TOKENS,
  defaultColors,
  parseThemeJson,
  serializeTheme,
  toInputHex
} from "./themeEditorLogic";

describe("serializeTheme / parseThemeJson", () => {
  it("exporta sólo lo fijado y la fuente sólo si se eligió", () => {
    expect(JSON.parse(serializeTheme({ primary: "#ff0000" }, null))).toEqual({ primary: "#ff0000" });
    expect(JSON.parse(serializeTheme({ primary: "#ff0000" }, "roboto"))).toEqual({
      primary: "#ff0000",
      font: "roboto"
    });
  });

  it("ida y vuelta", () => {
    const text = serializeTheme({ bg: "#101010", danger: "#aa0000" }, "system");
    expect(parseThemeJson(text)).toEqual({
      ok: true,
      colors: { bg: "#101010", danger: "#aa0000" },
      font: "system",
      ignored: []
    });
  });

  it("normaliza a #rrggbb y avisa de las claves que no conoce", () => {
    expect(parseThemeJson('{"primary":"rgb(255, 0, 0)","extra":1}')).toEqual({
      ok: true,
      colors: { primary: "#ff0000" },
      font: null,
      ignored: ["extra"]
    });
  });

  it.each([
    ["no es JSON", "{nope"],
    ["no es un objeto", "[1]"],
    ["color inválido", '{"primary":"red"}'],
    ["color que no es texto", '{"bg":3}'],
    ["fuente desconocida", '{"font":"comic"}']
  ])("rechaza todo el archivo si %s", (_name, text) => {
    expect(parseThemeJson(text).ok).toBe(false);
  });
});

describe("defaultColors / toInputHex", () => {
  it("claro y oscuro salen de los tokens del repo", () => {
    expect(defaultColors("light").primary).toBe("#5457e0");
    expect(defaultColors("dark").primary).toBe("#8487f2");
  });

  it("devuelve el fallback si el valor no es un color que se pueda leer", () => {
    expect(toInputHex("red", "#123456")).toBe("#123456");
    expect(toInputHex(undefined, "#123456")).toBe("#123456");
    expect(toInputHex("rgb(0, 0, 255)", "#123456")).toBe("#0000ff");
  });
});

describe("buildContrastReport", () => {
  it("un mapa vacío es «no se pudo medir», nunca «todo bien»", () => {
    expect(buildContrastReport({})).toEqual({ status: "unavailable" });
  });

  it("cuenta lo que no pudo resolver en vez de ocultarlo", () => {
    const report = buildContrastReport({ "--kapi-ink": "#000000", "--kapi-card": "#ffffff" });
    expect(report).toMatchObject({ status: "measured", failures: [] });
    expect(report.status === "measured" && report.unmeasured).toBe(CONTRAST_TOKENS.length - 2);
  });

  it("reporta el par que no llega", () => {
    const report = buildContrastReport({ "--kapi-primary": "#ffff00", "--kapi-card": "#ffffff" });
    expect(report.status === "measured" && report.failures.map((f) => f.foreground)).toEqual([
      "--kapi-primary"
    ]);
  });
});
