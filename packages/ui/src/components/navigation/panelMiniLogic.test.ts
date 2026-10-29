import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { miniInitial, miniTooltipLabel, nodeText, resolveGone, resolveMini } from "./panelMiniLogic";

describe("nodeText", () => {
  it("texto plano de un ReactNode (strings, números, arrays y elementos anidados)", () => {
    expect(nodeText("Mi trabajo")).toBe("Mi trabajo");
    expect(nodeText(22)).toBe("22");
    expect(nodeText(["Todos ", "los ", createElement("b", null, "trámites")])).toBe("Todos los trámites");
    expect(nodeText(null)).toBe("");
    expect(nodeText(false)).toBe("");
  });
});

describe("miniInitial", () => {
  it("primera letra o dígito en mayúscula; nada si no hay", () => {
    expect(miniInitial("  urgentes")).toBe("U");
    expect(miniInitial("¿Ayuda?")).toBe("A");
    expect(miniInitial("…")).toBe("");
  });
});

describe("miniTooltipLabel", () => {
  it("título y aviso separados por un punto medio", () => {
    expect(miniTooltipLabel("Mi trabajo", "22 esperando tu acción")).toBe(
      "Mi trabajo · 22 esperando tu acción"
    );
    expect(miniTooltipLabel("Nuevo trámite", null)).toBe("Nuevo trámite");
  });
});

describe("resolveMini", () => {
  it("mini sólo plegado, en modo mini y fuera de móvil", () => {
    expect(resolveMini({ collapsedMode: "mini", open: false, mobile: false })).toBe(true);
    expect(resolveMini({ collapsedMode: "mini", open: true, mobile: false })).toBe(false);
    expect(resolveMini({ collapsedMode: "mini", open: false, mobile: true })).toBe(false);
    expect(resolveMini({ collapsedMode: "hidden", open: false, mobile: false })).toBe(false);
    expect(resolveMini({ open: false, mobile: false })).toBe(false);
    // `none` no deja tira: no es mini.
    expect(resolveMini({ collapsedMode: "none", open: false, mobile: false })).toBe(false);
  });
});

describe("resolveGone", () => {
  it("no queda nada sólo plegado, en modo none y fuera de móvil", () => {
    expect(resolveGone({ collapsedMode: "none", open: false, mobile: false })).toBe(true);
    expect(resolveGone({ collapsedMode: "none", open: true, mobile: false })).toBe(false);
    // En móvil es un drawer: el modo no aplica.
    expect(resolveGone({ collapsedMode: "none", open: false, mobile: true })).toBe(false);
  });

  it("hidden, mini y el default dejan algo (botón o tira)", () => {
    expect(resolveGone({ collapsedMode: "hidden", open: false, mobile: false })).toBe(false);
    expect(resolveGone({ collapsedMode: "mini", open: false, mobile: false })).toBe(false);
    expect(resolveGone({ open: false, mobile: false })).toBe(false);
  });
});
