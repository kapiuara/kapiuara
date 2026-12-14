import { describe, expect, it } from "vitest";
import { KAPI_THEME_BOOT_SCRIPT, kapiThemeScript } from "./themeScript";

// El script de arranque corre en el `<head>` antes de que exista la app: acá se lo ejecuta contra un
// documento y un storage falsos, así cada caso controla exactamente qué ve (sin jsdom de por medio).

type FakeEl = {
  nodeType: number;
  attrs: Map<string, string>;
  setAttribute: (k: string, v: string) => void;
  getAttribute: (k: string) => string | null;
  matches: () => boolean;
  querySelectorAll: () => FakeEl[];
};

const fakeElement = (): FakeEl => {
  const attrs = new Map<string, string>();
  return {
    nodeType: 1,
    attrs,
    setAttribute: (k, v) => void attrs.set(k, v),
    getAttribute: (k) => attrs.get(k) ?? null,
    matches: () => false,
    querySelectorAll: () => []
  };
};

type Run = { storage?: Record<string, string> | "throws" | "missing"; systemDark?: boolean; code?: string };

const run = ({ storage = {}, systemDark = false, code = KAPI_THEME_BOOT_SCRIPT }: Run = {}) => {
  const html = fakeElement();
  const document = { documentElement: html, readyState: "complete" };
  const matchMedia = (q: string) => ({ matches: systemDark && q === "(prefers-color-scheme: dark)" });
  const window: Record<string, unknown> = { matchMedia };
  if (storage === "throws") {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("SecurityError");
      }
    });
  } else if (storage !== "missing") {
    window.localStorage = { getItem: (k: string) => storage[k] ?? null };
  }
  new Function("window", "document", "matchMedia", code)(window, document, matchMedia);
  return html;
};

describe("script de arranque (tema en el <html> antes de pintar)", () => {
  it("oscuro guardado: `data-theme=dark` en el <html>", () => {
    expect(run({ storage: { "kapi:theme": "dark" } }).getAttribute("data-theme")).toBe("dark");
  });

  it("claro guardado gana aunque el SO esté en oscuro", () => {
    const html = run({ storage: { "kapi:theme": "light" }, systemDark: true });
    expect(html.getAttribute("data-theme")).toBe("light");
  });

  it("sin preferencia guardada sigue al SO", () => {
    expect(run({ systemDark: true }).getAttribute("data-theme")).toBe("dark");
    expect(run({ systemDark: false }).getAttribute("data-theme")).toBe("light");
  });

  it("`system` guardado también sigue al SO", () => {
    expect(run({ storage: { "kapi:theme": "system" }, systemDark: true }).getAttribute("data-theme")).toBe(
      "dark"
    );
  });

  it("si leer el storage tira, no rompe y sigue al SO", () => {
    expect(() => run({ storage: "throws", systemDark: true })).not.toThrow();
    expect(run({ storage: "throws", systemDark: true }).getAttribute("data-theme")).toBe("dark");
  });

  it("sin localStorage sigue al SO", () => {
    expect(run({ storage: "missing", systemDark: true }).getAttribute("data-theme")).toBe("dark");
  });

  it("respeta el namespace", () => {
    const code = kapiThemeScript({ namespace: "miapp" });
    expect(
      run({ storage: { "miapp:theme": "dark", "kapi:theme": "light" }, code }).getAttribute("data-theme")
    ).toBe("dark");
  });

  it("`KAPI_THEME_BOOT_SCRIPT` es el script con el namespace por defecto", () => {
    expect(KAPI_THEME_BOOT_SCRIPT).toBe(kapiThemeScript());
  });
});

describe("script de arranque · defaultPreference (2.29.0)", () => {
  it("sin nada guardado aplica el default de la app, aunque el SO esté en oscuro", () => {
    const code = kapiThemeScript({ defaultPreference: "light" });
    expect(run({ systemDark: true, code }).getAttribute("data-theme")).toBe("light");
    expect(run({ code: kapiThemeScript({ defaultPreference: "dark" }) }).getAttribute("data-theme")).toBe(
      "dark"
    );
  });

  it("lo guardado le gana al default", () => {
    const code = kapiThemeScript({ defaultPreference: "light" });
    expect(run({ storage: { "kapi:theme": "dark" }, code }).getAttribute("data-theme")).toBe("dark");
    expect(
      run({ storage: { "kapi:theme": "system" }, systemDark: true, code }).getAttribute("data-theme")
    ).toBe("dark");
  });

  it("un valor guardado inválido o un storage que tira caen al default", () => {
    const code = kapiThemeScript({ defaultPreference: "light" });
    expect(
      run({ storage: { "kapi:theme": "sepia" }, systemDark: true, code }).getAttribute("data-theme")
    ).toBe("light");
    expect(run({ storage: "throws", systemDark: true, code }).getAttribute("data-theme")).toBe("light");
  });

  it("`system` (o nada) es el default de siempre: el mismo script", () => {
    expect(kapiThemeScript({ defaultPreference: "system" })).toBe(kapiThemeScript());
  });
});
