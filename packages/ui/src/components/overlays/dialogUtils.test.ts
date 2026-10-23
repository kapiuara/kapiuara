import { describe, expect, it } from "vitest";
import {
  clamp,
  createScrollLock,
  dialogNameProps,
  maxTransitionMs,
  modalClasses,
  originFromRect,
  parseCssTime,
  toCssSize
} from "./dialogUtils";

describe("clamp", () => {
  it("limita al rango", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });
});

describe("toCssSize", () => {
  it("number → px", () => expect(toCssSize(520, "1px")).toBe("520px"));
  it("string numérico → px", () => expect(toCssSize("480", "1px")).toBe("480px"));
  it("string con unidad pasa tal cual", () => expect(toCssSize("40rem", "1px")).toBe("40rem"));
  it("inválido / vacío → fallback", () => {
    expect(toCssSize(undefined, "520px")).toBe("520px");
    expect(toCssSize(0, "520px")).toBe("520px");
    expect(toCssSize(Number.NaN, "520px")).toBe("520px");
    expect(toCssSize("  ", "520px")).toBe("520px");
  });
});

describe("modalClasses", () => {
  it("md no agrega modificador", () => expect(modalClasses()).toBe("kapiuara-modal"));
  it("compone tamaño y className", () =>
    expect(modalClasses("sm", "x")).toBe("kapiuara-modal kapiuara-modal--sm x"));
});

describe("tiempos de transición", () => {
  it("parsea s y ms", () => {
    expect(parseCssTime("0.28s")).toBe(280);
    expect(parseCssTime("150ms")).toBe(150);
    expect(parseCssTime("nope")).toBe(0);
  });
  it("toma la más larga sumando delay", () => {
    expect(maxTransitionMs("0.3s, 0.1s", "0s")).toBe(300);
    expect(maxTransitionMs("0.1s, 0.1s", "0s, 0.2s")).toBe(300);
  });
  it("0s → nada que esperar", () => expect(maxTransitionMs("0s", "0s")).toBe(0));
});

describe("createScrollLock", () => {
  const setup = () => {
    const target = { style: { overflow: "auto", paddingRight: "4px" } };
    const lock = createScrollLock({
      getTarget: () => target,
      measure: () => ({ scrollbar: 15, padding: 4 })
    });
    return { target, lock };
  };

  it("bloquea y compensa la barra; restaura al soltar", () => {
    const { target, lock } = setup();
    const release = lock.acquire();
    expect(target.style.overflow).toBe("hidden");
    expect(target.style.paddingRight).toBe("19px");
    release();
    expect(target.style).toEqual({ overflow: "auto", paddingRight: "4px" });
  });

  it("con varios diálogos sólo el último en soltar restaura", () => {
    const { target, lock } = setup();
    const a = lock.acquire();
    const b = lock.acquire();
    expect(lock.getCount()).toBe(2);
    a();
    expect(target.style.overflow).toBe("hidden");
    b();
    expect(target.style.overflow).toBe("auto");
  });

  it("soltar dos veces el mismo lock es idempotente", () => {
    const { target, lock } = setup();
    const a = lock.acquire();
    const b = lock.acquire();
    a();
    a();
    expect(lock.getCount()).toBe(1);
    expect(target.style.overflow).toBe("hidden");
    b();
    expect(lock.getCount()).toBe(0);
  });
});

describe("originFromRect", () => {
  const vp = { width: 900, height: 600 };
  it("maps a rect to a thirds-based transform-origin", () => {
    expect(originFromRect({ left: 10, top: 10, width: 100 }, vp)).toBe("left top");
    expect(originFromRect({ left: 400, top: 250, width: 100 }, vp)).toBe("center center");
    expect(originFromRect({ left: 780, top: 550, width: 100 }, vp)).toBe("right bottom");
  });
});

describe("dialogNameProps", () => {
  const base = { titleId: "t1", title: "Editar", hideHeader: false };
  it("con header visible, el título nombra vía aria-labelledby", () => {
    expect(dialogNameProps(base)).toEqual({ "aria-labelledby": "t1", "aria-label": undefined });
  });
  it("sin header, el título string pasa a aria-label", () => {
    expect(dialogNameProps({ ...base, hideHeader: true })).toEqual({
      "aria-labelledby": undefined,
      "aria-label": "Editar"
    });
  });
  it("aria-labelledby del consumidor gana siempre", () => {
    expect(dialogNameProps({ ...base, "aria-labelledby": "x", "aria-label": "Otro" })).toEqual({
      "aria-labelledby": "x",
      "aria-label": undefined
    });
  });
  it("aria-label del consumidor gana sobre el título (con o sin header)", () => {
    expect(dialogNameProps({ ...base, "aria-label": "Ficha" })).toEqual({
      "aria-labelledby": undefined,
      "aria-label": "Ficha"
    });
    expect(dialogNameProps({ ...base, hideHeader: true, "aria-label": "Ficha" })["aria-label"]).toBe("Ficha");
  });
  it("título no string sin header: sin nombre propio", () => {
    expect(dialogNameProps({ titleId: "t1", title: undefined, hideHeader: true })).toEqual({
      "aria-labelledby": undefined,
      "aria-label": undefined
    });
  });
});
