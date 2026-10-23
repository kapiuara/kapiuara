import { describe, expect, it } from "vitest";
import { statClasses, statIconTone } from "./statLogic";

describe("statClasses", () => {
  it("default neutral: sin clase de tono", () => {
    expect(statClasses()).toBe("kapiuara-card kapiuara-statcard");
  });
  it("tono y className", () => {
    expect(statClasses({ tone: "danger", className: "x" })).toBe(
      "kapiuara-card kapiuara-statcard kapiuara-statcard--danger x"
    );
  });
  it("modificador con ícono", () => {
    expect(statClasses({ hasIcon: true })).toBe("kapiuara-card kapiuara-statcard kapiuara-statcard--icon");
  });
  it("tono del tile", () => {
    expect(statIconTone()).toBe("primary");
    expect(statIconTone("danger")).toBe("danger");
    expect(statIconTone("danger", "info")).toBe("info");
  });
});
