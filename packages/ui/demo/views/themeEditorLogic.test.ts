import { describe, expect, it } from "vitest";
import {
  buildContrastReport,
  CONTRAST_TOKENS,
  defaultColors,
  defaultRadii,
  parseThemeJson,
  RADIUS_FIELDS,
  radiusPreset,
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
      radii: {},
      ignored: []
    });
  });

  it("normaliza a #rrggbb y avisa de las claves que no conoce", () => {
    expect(parseThemeJson('{"primary":"rgb(255, 0, 0)","extra":1}')).toEqual({
      ok: true,
      colors: { primary: "#ff0000" },
      font: null,
      radii: {},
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
    expect(defaultColors("light").primary).toBe("#6c4fdf");
    expect(defaultColors("dark").primary).toBe("#967ff2");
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

describe("radii", () => {
  it("los defaults salen de los tokens del repo", () => {
    expect(defaultRadii()).toEqual({ control: "10px", box: "10px", surface: "18px", squircle: "32%" });
  });

  it("cada default coincide con un preset, y los presets de un mismo control no se repiten", () => {
    const defaults = defaultRadii();
    for (const field of RADIUS_FIELDS) {
      expect(radiusPreset(field.key, defaults[field.key])).toBeDefined();
      const values = field.presets.map((p) => p.value);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("radiusPreset devuelve el preset de un valor, o undefined si no coincide con ninguno", () => {
    expect(radiusPreset("control", "999px")?.label).toBe("Pastilla");
    expect(radiusPreset("box", "6px")?.label).toBe("Suave");
    expect(radiusPreset("control", " 999px ")?.label).toBe("Pastilla");
    expect(radiusPreset("squircle", "50%")?.label).toBe("Círculo");
    expect(radiusPreset("control", "7px")).toBeUndefined();
    expect(radiusPreset("control", "50%")).toBeUndefined();
    expect(radiusPreset("surface", undefined)).toBeUndefined();
  });

  it("exporta los radios anidados bajo radii, y sólo si hay alguno", () => {
    expect(JSON.parse(serializeTheme({}, null, { control: "999px", squircle: "50%" }))).toEqual({
      radii: { control: "999px", squircle: "50%" }
    });
    expect(serializeTheme({ primary: "#ff0000" }, null, {})).not.toContain("radii");
    expect(serializeTheme({ primary: "#ff0000" }, null)).not.toContain("radii");
  });

  it("ida y vuelta con radios", () => {
    const text = serializeTheme({ bg: "#101010" }, "roboto", {
      control: "999px",
      box: "6px",
      surface: "10px"
    });
    expect(parseThemeJson(text)).toEqual({
      ok: true,
      colors: { bg: "#101010" },
      font: "roboto",
      radii: { control: "999px", box: "6px", surface: "10px" },
      ignored: []
    });
  });

  it("un JSON viejo sin radii sigue siendo válido", () => {
    const parsed = parseThemeJson('{"primary":"#ff0000"}');
    expect(parsed.ok && parsed.radii).toEqual({});
  });

  it("avisa de los radios que no conoce", () => {
    const parsed = parseThemeJson('{"radii":{"control":"6px","huge":"1px"}}');
    expect(parsed).toEqual({
      ok: true,
      colors: {},
      font: null,
      radii: { control: "6px" },
      ignored: ["radii.huge"]
    });
  });

  it.each([
    ["radii que no es objeto", '{"radii":"999px"}'],
    ["radii que es un arreglo", '{"radii":[]}'],
    ["control sin unidad", '{"radii":{"control":"10"}}'],
    ["control en porcentaje", '{"radii":{"control":"50%"}}'],
    ["box sin unidad", '{"radii":{"box":"10"}}'],
    ["box en porcentaje", '{"radii":{"box":"50%"}}'],
    ["surface que no es texto", '{"radii":{"surface":18}}'],
    ["squircle inválido", '{"radii":{"squircle":"redondo"}}'],
    ["un radio inválido junto a un color válido", '{"primary":"#ff0000","radii":{"control":"x"}}']
  ])("rechaza todo el archivo si hay %s", (_name, text) => {
    expect(parseThemeJson(text).ok).toBe(false);
  });
});
