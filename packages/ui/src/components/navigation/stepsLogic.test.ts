import { describe, expect, it } from "vitest";
import { resolveSteps, stepsClasses } from "./stepsLogic";

const ids = (...list: string[]) => list.map((id) => ({ id }));

describe("resolveSteps", () => {
  it("deriva estados desde current: antes completo, current en curso, después pendiente", () => {
    expect(resolveSteps(ids("a", "b", "c"), "b")).toEqual({
      statuses: ["complete", "current", "upcoming"],
      currentIndex: 1
    });
  });

  it("el estado explícito de un paso gana sobre el derivado", () => {
    const steps = [
      { id: "a" },
      { id: "b", status: "error" as const },
      { id: "c", status: "complete" as const }
    ];
    expect(resolveSteps(steps, "b")).toEqual({
      statuses: ["complete", "error", "complete"],
      currentIndex: 1
    });
  });

  it("con current, un «current» explícito en otro paso se resuelve por posición: hay un solo paso en curso", () => {
    const steps = [
      { id: "a", status: "current" as const },
      { id: "b" },
      { id: "c", status: "current" as const }
    ];
    expect(resolveSteps(steps, "b")).toEqual({
      statuses: ["complete", "current", "upcoming"],
      currentIndex: 1
    });
  });

  it("sin current usa sólo estados explícitos (el resto pendiente) y marca el primer «current»", () => {
    const steps = [
      { id: "a", status: "complete" as const },
      { id: "b", status: "current" as const },
      { id: "c" }
    ];
    expect(resolveSteps(steps, undefined)).toEqual({
      statuses: ["complete", "current", "upcoming"],
      currentIndex: 1
    });
    expect(resolveSteps(ids("a", "b"), undefined)).toEqual({
      statuses: ["upcoming", "upcoming"],
      currentIndex: -1
    });
  });

  it("un current que no existe se trata como ausente", () => {
    expect(resolveSteps(ids("a", "b"), "zz")).toEqual({
      statuses: ["upcoming", "upcoming"],
      currentIndex: -1
    });
  });

  it("lista vacía", () => {
    expect(resolveSteps([], "a")).toEqual({ statuses: [], currentIndex: -1 });
  });
});

describe("stepsClasses", () => {
  it("orientación y tamaño", () => {
    expect(stepsClasses("vertical", "md")).toBe("kapi-steps kapi-steps--vertical kapi-steps--md");
    expect(stepsClasses("horizontal", "sm")).toBe("kapi-steps kapi-steps--horizontal kapi-steps--sm");
    expect(stepsClasses("vertical", "xl")).toBe("kapi-steps kapi-steps--vertical kapi-steps--xl");
  });
});
