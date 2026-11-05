import { describe, expect, it } from "vitest";
import { directionOf, logicalArrowKey, logicalKeyOf, physicalSide, resolveDirection } from "./directionLogic";

// Sin DOM (proyecto `logic`): un elemento mínimo con `closest` y `getAttribute`.
type FakeEl = { dir?: string; parent?: FakeEl };
const el = (dir?: string, parent?: FakeEl): Element => {
  const self: FakeEl = { ...(dir === undefined ? {} : { dir }), ...(parent ? { parent } : {}) };
  const wrap = (n: FakeEl): Element =>
    ({
      getAttribute: (name: string) => (name === "dir" ? (n.dir ?? null) : null),
      closest: () => {
        for (let c: FakeEl | undefined = n; c; c = c.parent) if (c.dir !== undefined) return wrap(c);
        return null;
      }
    }) as unknown as Element;
  return wrap(self);
};

describe("resolveDirection (única fuente)", () => {
  it("un dir declarado en el DOM le gana al del provider", () => {
    expect(resolveDirection(el(undefined, { dir: "ltr" }), "rtl")).toBe("ltr");
    expect(resolveDirection(el(undefined, { dir: "rtl" }), "ltr")).toBe("rtl");
  });

  it("sin dir en el DOM usa el del provider; sin ninguno, ltr", () => {
    expect(resolveDirection(el(), "rtl")).toBe("rtl");
    expect(resolveDirection(el())).toBe("ltr");
    expect(resolveDirection(null, "rtl")).toBe("rtl");
    expect(resolveDirection(undefined)).toBe("ltr");
  });

  it("un valor declarado que no es rtl (auto, vacío) es ltr aunque el provider diga rtl", () => {
    expect(resolveDirection(el("auto"), "rtl")).toBe("ltr");
  });
});

describe("directionOf", () => {
  it("sin dir en la cadena es ltr", () => {
    expect(directionOf(el())).toBe("ltr");
  });

  it("toma el dir del ancestro más cercano", () => {
    const root: FakeEl = { dir: "rtl" };
    const inner: FakeEl = { dir: "ltr", parent: root };
    expect(directionOf(el(undefined, root))).toBe("rtl");
    expect(directionOf(el(undefined, inner))).toBe("ltr");
    expect(directionOf(el("RTL"))).toBe("rtl");
  });

  it("null o un dir desconocido es ltr", () => {
    expect(directionOf(null)).toBe("ltr");
    expect(directionOf(el("auto"))).toBe("ltr");
  });
});

describe("logicalArrowKey", () => {
  it("en LTR no cambia nada", () => {
    expect(logicalArrowKey("ArrowLeft", "ltr")).toBe("ArrowLeft");
    expect(logicalArrowKey("ArrowRight", "ltr")).toBe("ArrowRight");
  });

  it("en RTL intercambia las flechas horizontales y deja el resto", () => {
    expect(logicalArrowKey("ArrowLeft", "rtl")).toBe("ArrowRight");
    expect(logicalArrowKey("ArrowRight", "rtl")).toBe("ArrowLeft");
    expect(logicalArrowKey("ArrowUp", "rtl")).toBe("ArrowUp");
    expect(logicalArrowKey("Home", "rtl")).toBe("Home");
  });

  it("logicalKeyOf lee la dirección del currentTarget", () => {
    expect(logicalKeyOf({ key: "ArrowLeft", currentTarget: el("rtl") })).toBe("ArrowRight");
    expect(logicalKeyOf({ key: "ArrowLeft", currentTarget: el() })).toBe("ArrowLeft");
    expect(logicalKeyOf({ key: "ArrowLeft", currentTarget: null })).toBe("ArrowLeft");
  });
});

describe("physicalSide", () => {
  it("LTR: el mismo lado; RTL: el espejo", () => {
    expect(physicalSide("left", "ltr")).toBe("left");
    expect(physicalSide("right", "ltr")).toBe("right");
    expect(physicalSide("left", "rtl")).toBe("right");
    expect(physicalSide("right", "rtl")).toBe("left");
  });
});
