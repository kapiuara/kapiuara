import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  controlSizeName,
  controlSizeStyle,
  isKapiSize,
  KAPI_WIDTH_PX,
  resolveSpace,
  resolveHeight,
  resolveWidth,
  withControlSize
} from "./scaleLogic";

describe("escala de tamaños compartida", () => {
  it("reconoce los cinco pasos y nada más", () => {
    for (const s of ["xs", "sm", "md", "lg", "xl"]) expect(isKapiSize(s)).toBe(true);
    for (const s of ["2xl", "base", "", 12, undefined]) expect(isKapiSize(s)).toBe(false);
  });

  it("un control con alto propio dibuja el paso md y fija --kapi-ctl-h en px", () => {
    expect(controlSizeName(36)).toBe("md");
    expect(controlSizeName("xl")).toBe("xl");
    expect(controlSizeName(undefined)).toBe("md");
    expect(controlSizeStyle(36)).toEqual({ "--kapi-ctl-h": "36px" });
    expect(controlSizeStyle("sm")).toBeUndefined();
    expect(controlSizeStyle(0)).toBeUndefined();
    expect(controlSizeStyle(Number.NaN)).toBeUndefined();
  });

  it("el style del consumidor gana y un nombre no crea un objeto nuevo", () => {
    const style = { color: "red" };
    expect(withControlSize("lg", style)).toBe(style);
    expect(withControlSize(30, { "--kapi-ctl-h": "50px" } as never)).toEqual({ "--kapi-ctl-h": "50px" });
    expect(withControlSize(30, undefined)).toEqual({ "--kapi-ctl-h": "30px" });
  });

  it("un espacio con nombre es su token; un número, px; otro string pasa tal cual", () => {
    expect(resolveSpace("md")).toBe("var(--kapi-space-md)");
    expect(resolveSpace("2xl")).toBe("var(--kapi-space-2xl)");
    expect(resolveSpace("3xl")).toBe("var(--kapi-space-3xl)");
    expect(resolveSpace(12)).toBe("12px");
    expect(resolveSpace("1rem")).toBe("1rem");
    expect(resolveSpace(undefined)).toBeUndefined();
  });
});

describe("anchos con nombre", () => {
  it("un nombre es su token, full es 100%, un número px y otro string pasa", () => {
    expect(resolveWidth("lg")).toBe("var(--kapi-width-lg)");
    expect(resolveWidth("form")).toBe("var(--kapi-width-form)");
    expect(resolveWidth("reading")).toBe("var(--kapi-width-reading)");
    expect(resolveWidth("narrow")).toBe("var(--kapi-width-narrow)");
    expect(resolveWidth("full")).toBe("100%");
    expect(resolveWidth(420)).toBe("420px");
    expect(resolveWidth("60ch")).toBe("60ch");
    expect(resolveWidth(undefined)).toBeUndefined();
  });

  it("los px de KAPI_WIDTH_PX son los de tokens.css", () => {
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../../../tokens/tokens.css"),
      "utf8"
    );
    for (const [name, px] of Object.entries(KAPI_WIDTH_PX)) {
      expect(new RegExp(`--kapi-width-${name}:\\s*(\\d+)px`).exec(css)?.[1], name).toBe(String(px));
    }
  });
});

describe("resolveHeight", () => {
  it("un nombre de uso lee su token; número = px; otro string pasa tal cual", () => {
    expect(resolveHeight("row")).toBe("var(--kapi-height-row)");
    expect(resolveHeight("card")).toBe("var(--kapi-height-card)");
    expect(resolveHeight("panel")).toBe("var(--kapi-height-panel)");
    expect(resolveHeight("viewer")).toBe("var(--kapi-height-viewer)");
    expect(resolveHeight(64)).toBe("64px");
    expect(resolveHeight("26rem")).toBe("26rem");
    expect(resolveHeight(undefined)).toBeUndefined();
  });

  it("cada nombre existe en tokens.css", () => {
    const css = readFileSync(join(import.meta.dirname, "../../../tokens/tokens.css"), "utf8");
    for (const name of ["row", "card", "panel", "viewer"]) expect(css).toContain(`--kapi-height-${name}:`);
  });
});
