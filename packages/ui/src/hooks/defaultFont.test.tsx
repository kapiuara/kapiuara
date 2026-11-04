import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { FONTS, useKapiThemeState, type KapiThemeState } from "./useKapiTheme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("fuente por defecto: Roboto", () => {
  it("el token --kapi-font arranca con Roboto Variable (self-hosted vía @fontsource-variable/roboto)", () => {
    const css = readFileSync(resolve(__dirname, "../../../tokens/tokens.css"), "utf8");
    expect(css).toMatch(/--kapi-font: "Roboto Variable", "Roboto", system-ui, sans-serif;/);
  });

  it("FONTS.roboto usa la familia variable y Nunito sigue disponible", () => {
    expect(FONTS.roboto).toBe("'Roboto Variable', 'Roboto', system-ui, sans-serif");
    expect(FONTS.nunito).toContain("Nunito Variable");
  });

  it("sin preferencia guardada, el estado del tema dice roboto", () => {
    let seen: KapiThemeState | null = null;
    const Probe = () => {
      seen = useKapiThemeState();
      return null;
    };
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<Probe />));
    expect(seen!.font).toBe("roboto");
    expect(seen!.fontChosen).toBe(false);
    act(() => root.unmount());
  });

  it("una preferencia guardada de Nunito se respeta", () => {
    localStorage.setItem("kapi:font", "nunito");
    let seen: KapiThemeState | null = null;
    const Probe = () => {
      seen = useKapiThemeState();
      return null;
    };
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<Probe />));
    expect(seen!.font).toBe("nunito");
    act(() => root.unmount());
  });
});
