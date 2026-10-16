import { describe, expect, it } from "vitest";
import { addRecentEntry, removeRecentEntry, type RecentEntry } from "./recentLogic";

const e = (id: string, at = 0): RecentEntry => ({ id, label: id.toUpperCase(), at });

describe("addRecentEntry", () => {
  it("antepone la entrada nueva con la hora dada", () => {
    const out = addRecentEntry([e("a")], { id: "b", label: "B" }, 8, 100);
    expect(out.map((x) => x.id)).toEqual(["b", "a"]);
    expect(out[0]?.at).toBe(100);
  });

  it("deduplica por id: mueve al frente y refresca at", () => {
    const out = addRecentEntry([e("a", 1), e("b", 2), e("c", 3)], { id: "c", label: "C" }, 8, 50);
    expect(out.map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(out[0]?.at).toBe(50);
  });

  it("recorta los más viejos al superar max", () => {
    const out = addRecentEntry([e("a"), e("b"), e("c")], { id: "d", label: "D" }, 3, 1);
    expect(out.map((x) => x.id)).toEqual(["d", "a", "b"]);
  });

  it("no muta la lista original", () => {
    const list = [e("a")];
    addRecentEntry(list, { id: "b", label: "B" }, 8, 1);
    expect(list).toHaveLength(1);
  });
});

describe("removeRecentEntry", () => {
  it("quita por id preservando el orden", () => {
    const out = removeRecentEntry([e("a"), e("b"), e("c")], "b");
    expect(out.map((x) => x.id)).toEqual(["a", "c"]);
  });

  it("id inexistente deja la lista igual", () => {
    expect(removeRecentEntry([e("a")], "z")).toHaveLength(1);
  });
});
