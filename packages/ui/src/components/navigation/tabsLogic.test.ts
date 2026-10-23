import { describe, expect, it } from "vitest";
import { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";

const IDS = ["a", "b", "c"];

describe("nextTabId", () => {
  it("ArrowRight avanza y vuelve al inicio", () => {
    expect(nextTabId(IDS, "a", "ArrowRight")).toBe("b");
    expect(nextTabId(IDS, "c", "ArrowRight")).toBe("a");
  });
  it("ArrowLeft retrocede y vuelve al final", () => {
    expect(nextTabId(IDS, "b", "ArrowLeft")).toBe("a");
    expect(nextTabId(IDS, "a", "ArrowLeft")).toBe("c");
  });
  it("Home y End saltan a los extremos", () => {
    expect(nextTabId(IDS, "b", "Home")).toBe("a");
    expect(nextTabId(IDS, "b", "End")).toBe("c");
  });
  it("id desconocido: ArrowRight va a la primera, ArrowLeft a la última", () => {
    expect(nextTabId(IDS, "zzz", "ArrowRight")).toBe("a");
    expect(nextTabId(IDS, "zzz", "ArrowLeft")).toBe("c");
  });
  it("tecla ajena o lista vacía: undefined", () => {
    expect(nextTabId(IDS, "a", "Enter")).toBeUndefined();
    expect(nextTabId([], "a", "ArrowRight")).toBeUndefined();
  });
});

describe("tabClasses", () => {
  it("marca la pestaña activa", () => {
    expect(tabClasses(true)).toBe("kapiuara-tab kapiuara-tab--on");
    expect(tabClasses(false)).toBe("kapiuara-tab");
  });
});

describe("tabId / tabPanelId", () => {
  it("derivan ids vinculados de la base y el id de la pestaña", () => {
    expect(tabId("sec", "datos")).toBe("sec-tab-datos");
    expect(tabPanelId("sec", "datos")).toBe("sec-panel-datos");
  });
});
