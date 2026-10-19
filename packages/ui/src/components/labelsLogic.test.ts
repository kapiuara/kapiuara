import { describe, expect, it } from "vitest";
import { withLabels } from "./labelsLogic";

describe("withLabels", () => {
  const defaults = { close: "Cerrar", next: "Siguiente" };
  it("sin overrides devuelve los defaults", () => {
    expect(withLabels(defaults)).toEqual(defaults);
    expect(withLabels(defaults, {})).toEqual(defaults);
  });
  it("pisa sólo las claves que llegan", () => {
    expect(withLabels(defaults, { close: "Close" })).toEqual({ close: "Close", next: "Siguiente" });
  });
  it("una clave en undefined no borra el default", () => {
    expect(withLabels(defaults, { close: undefined })).toEqual(defaults);
  });
  it("acepta arrays (meses, días) como valor", () => {
    expect(withLabels({ days: ["L", "M"] }, { days: ["Mo", "Tu"] })).toEqual({ days: ["Mo", "Tu"] });
  });
  it("no muta los defaults", () => {
    const d = { a: "1" };
    withLabels(d, { a: "2" });
    expect(d).toEqual({ a: "1" });
  });
});
