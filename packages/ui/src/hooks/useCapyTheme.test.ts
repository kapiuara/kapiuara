import { beforeEach, describe, expect, it } from "vitest";
import { FONTS, isFontKey, isTheme, readStored, themeRootStyle } from "./useCapyTheme";

describe("readStored", () => {
  beforeEach(() => localStorage.clear());
  it("devuelve el fallback si no hay valor", () => {
    expect(readStored("v2_theme", "light")).toBe("light");
  });
  it("devuelve el valor guardado", () => {
    localStorage.setItem("v2_theme", "dark");
    expect(readStored("v2_theme", "light")).toBe("dark");
  });
});

describe("validadores", () => {
  it("isTheme / isFontKey rechazan valores desconocidos", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("sepia")).toBe(false);
    expect(isFontKey("nunito")).toBe(true);
    expect(isFontKey("roboto")).toBe(true);
    expect(isFontKey("system")).toBe(true);
    expect(isFontKey("comic")).toBe(false);
  });
});

describe("themeRootStyle", () => {
  it("setea la fuente y omite el acento si está vacío", () => {
    expect(themeRootStyle({ font: "nunito", accent: "" })).toEqual({ "--capy-font": FONTS.nunito });
  });
  it("resuelve la familia de Roboto", () => {
    expect(themeRootStyle({ font: "roboto", accent: "" })).toEqual({ "--capy-font": FONTS.roboto });
    expect(FONTS.roboto).toContain("Roboto");
  });
  it("incluye --capy-primary cuando hay acento", () => {
    expect(themeRootStyle({ font: "system", accent: "#ff0000" })).toEqual({
      "--capy-font": FONTS.system,
      "--capy-primary": "#ff0000"
    });
  });
});
