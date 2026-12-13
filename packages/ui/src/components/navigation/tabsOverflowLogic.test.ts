import { describe, expect, it } from "vitest";
import { splitTabsOverflow } from "./tabsOverflowLogic";

const six = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, width: 100 }));

describe("splitTabsOverflow", () => {
  it("without tabs there is nothing to split", () => {
    expect(splitTabsOverflow({ items: [], available: 300, more: 60, gap: 0 })).toEqual({
      visible: [],
      overflow: []
    });
  });

  it("unmeasured (available 0): every tab stays visible", () => {
    expect(splitTabsOverflow({ items: six, available: 0, more: 60, gap: 0 })).toEqual({
      visible: ["a", "b", "c", "d", "e", "f"],
      overflow: []
    });
  });

  it("everything fits: no menu, even when the menu button would not fit beside them", () => {
    expect(splitTabsOverflow({ items: six, available: 600, more: 60, gap: 0 }).overflow).toEqual([]);
    // 6 × 100 + 5 gaps of 4 = 620.
    expect(splitTabsOverflow({ items: six, available: 620, more: 60, gap: 4 }).overflow).toEqual([]);
    expect(splitTabsOverflow({ items: six, available: 619, more: 60, gap: 4 }).overflow).not.toEqual([]);
  });

  it("keeps the tabs that fit next to the menu button, in order; the rest go to the menu", () => {
    // Room for tabs: 350 − 60 = 290 → two tabs (200), a third would be 300.
    expect(splitTabsOverflow({ items: six, available: 350, more: 60, gap: 0 })).toEqual({
      visible: ["a", "b"],
      overflow: ["c", "d", "e", "f"]
    });
  });

  it("counts the gap between tabs and the one before the menu button", () => {
    // 290 − gap 10 before the button = 280 → a, b with one gap = 210; three = 320.
    expect(splitTabsOverflow({ items: six, available: 350, more: 60, gap: 10 }).visible).toEqual(["a", "b"]);
    // 400 − 60 − 10 = 330 → three tabs with two gaps = 320.
    expect(splitTabsOverflow({ items: six, available: 400, more: 60, gap: 10 }).visible).toEqual([
      "a",
      "b",
      "c"
    ]);
  });

  it("uses the real widths, not a count", () => {
    const items = [
      { id: "a", width: 40 },
      { id: "b", width: 200 },
      { id: "c", width: 40 }
    ];
    expect(splitTabsOverflow({ items, available: 250, more: 50, gap: 0 })).toEqual({
      visible: ["a"],
      overflow: ["b", "c"]
    });
  });

  it("always keeps at least one tab visible, even when none fits", () => {
    expect(splitTabsOverflow({ items: six, available: 80, more: 60, gap: 0 })).toEqual({
      visible: ["a"],
      overflow: ["b", "c", "d", "e", "f"]
    });
  });

  it("an active tab in the overflow takes the place of the last visible one", () => {
    expect(splitTabsOverflow({ items: six, available: 350, more: 60, gap: 0, active: "e" })).toEqual({
      visible: ["a", "e"],
      overflow: ["b", "c", "d", "f"]
    });
  });

  it("a wide active tab displaces as many visible tabs as it needs", () => {
    const items = [...six.slice(0, 5), { id: "f", width: 250 }];
    expect(splitTabsOverflow({ items, available: 400, more: 60, gap: 0, active: "f" })).toEqual({
      visible: ["f"],
      overflow: ["a", "b", "c", "d", "e"]
    });
  });

  it("an active tab that is already visible changes nothing", () => {
    expect(splitTabsOverflow({ items: six, available: 350, more: 60, gap: 0, active: "b" })).toEqual({
      visible: ["a", "b"],
      overflow: ["c", "d", "e", "f"]
    });
  });

  it("an unknown active id is ignored", () => {
    expect(splitTabsOverflow({ items: six, available: 350, more: 60, gap: 0, active: "zz" }).visible).toEqual(
      ["a", "b"]
    );
  });

  it("with the measured widths of five long labels, every active tab lands in a row that fits", () => {
    // Chromium, 1366px viewport, a 720px column (712 usable), «Más» 82px, gap 4: the 2.25.0 crash.
    const long = [
      { id: "estado", width: 184 },
      { id: "mesas", width: 206 },
      { id: "cursadas", width: 209 },
      { id: "provisoria", width: 151 },
      { id: "promociones", width: 175 }
    ];
    const room = 712 - 82 - 4;
    for (const { id } of long) {
      const split = splitTabsOverflow({ items: long, available: 712, more: 82, gap: 4, active: id });
      expect(split.visible).toContain(id);
      const row = split.visible.map((v) => long.find((t) => t.id === v)!.width);
      expect(row.reduce((a, b) => a + b, 0) + 4 * (row.length - 1)).toBeLessThanOrEqual(room);
      // Pure: the same inputs give the same split (no hidden state between calls).
      expect(splitTabsOverflow({ items: long, available: 712, more: 82, gap: 4, active: id })).toEqual(split);
    }
  });
});
