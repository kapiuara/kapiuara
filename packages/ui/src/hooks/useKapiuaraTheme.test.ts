import { beforeEach, describe, expect, it } from "vitest";
import {
  FONTS,
  isFontKey,
  isTheme,
  isThemePreference,
  readStored,
  readThemePreference,
  themeStorageKeys,
  resolveTheme,
  themeRootStyle,
  toggledPreference
} from "./useKapiuaraTheme";

describe("readStored", () => {
  beforeEach(() => localStorage.clear());
  it("devuelve el fallback si no hay valor", () => {
    expect(readStored("kapiuara:theme", "light")).toBe("light");
  });
  it("devuelve el valor guardado", () => {
    localStorage.setItem("kapiuara:theme", "dark");
    expect(readStored("kapiuara:theme", "light")).toBe("dark");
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
    expect(themeRootStyle({ font: "nunito", accent: "" })).toEqual({ "--kapiuara-font": FONTS.nunito });
  });
  it("resuelve la familia de Roboto", () => {
    expect(themeRootStyle({ font: "roboto", accent: "" })).toEqual({ "--kapiuara-font": FONTS.roboto });
    expect(FONTS.roboto).toContain("Roboto");
  });
  it("incluye --kapiuara-primary cuando hay acento", () => {
    expect(themeRootStyle({ font: "system", accent: "#ff0000" })).toEqual({
      "--kapiuara-font": FONTS.system,
      "--kapiuara-primary": "#ff0000"
    });
  });
});

describe("tema sistema", () => {
  it("isThemePreference acepta light, dark y system", () => {
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
  });
  it("resolveTheme: system sigue al SO; light/dark lo ignoran", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("readThemePreference: guardado válido, si no light (default de siempre)", () => {
    localStorage.clear();
    expect(readThemePreference()).toBe("light");
    localStorage.setItem("kapiuara:theme", "system");
    expect(readThemePreference()).toBe("system");
    localStorage.setItem("kapiuara:theme", "sepia");
    expect(readThemePreference()).toBe("light");
  });
  it("toggledPreference: alterna sobre lo que se ve y queda explícito", () => {
    expect(toggledPreference("dark")).toBe("light");
    expect(toggledPreference("light")).toBe("dark");
  });
});

describe("claves con namespace", () => {
  beforeEach(() => localStorage.clear());
  it("themeStorageKeys: default kapiuara:* y namespace propio", () => {
    expect(themeStorageKeys()).toEqual({
      theme: "kapiuara:theme",
      accent: "kapiuara:accent",
      font: "kapiuara:font",
      motion: "kapiuara:motion"
    });
    expect(themeStorageKeys("tramites").theme).toBe("tramites:theme");
  });
  it("readThemePreference migra v2_theme en la primera lectura", () => {
    localStorage.setItem("v2_theme", "dark");
    expect(readThemePreference()).toBe("dark");
    expect(localStorage.getItem("kapiuara:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
  it("readThemePreference con namespace lee su propia clave", () => {
    localStorage.setItem("kapiuara:theme", "dark");
    localStorage.setItem("tramites:theme", "system");
    expect(readThemePreference("tramites")).toBe("system");
    expect(readThemePreference()).toBe("dark");
  });
});
