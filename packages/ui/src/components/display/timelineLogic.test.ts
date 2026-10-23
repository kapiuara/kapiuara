import { describe, expect, it } from "vitest";
import { showConnector, timelineDotClass } from "./timelineLogic";

describe("timelineDotClass", () => {
  it("default primary", () => {
    expect(timelineDotClass()).toBe("kapiuara-tl-dot kapiuara-timeline__dot--primary");
  });
  it("tono explícito", () => {
    expect(timelineDotClass("danger")).toBe("kapiuara-tl-dot kapiuara-timeline__dot--danger");
  });
});

describe("showConnector", () => {
  it("oculta sólo en el último", () => {
    expect(showConnector(0, 3)).toBe(true);
    expect(showConnector(1, 3)).toBe(true);
    expect(showConnector(2, 3)).toBe(false);
  });
  it("un único ítem no tiene conector", () => {
    expect(showConnector(0, 1)).toBe(false);
  });
});
