import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { MENU } from "./menu";

type Node = { id: string; keywords?: readonly string[] | undefined; children?: readonly Node[] | undefined };
const leaves = (nodes: readonly Node[]): Node[] =>
  nodes.flatMap((node) => (node.children ? leaves(node.children) : [node]));

describe("catalog menu", () => {
  it("lists every catalog route exactly once", () => {
    const routes = CATALOG.flatMap((g) => g.sections.map((s) => `${g.id}/${s.id}`));
    expect(
      leaves(MENU)
        .map((node) => node.id)
        .sort()
    ).toEqual(routes.sort());
  });

  it("every component used as a keyword exists in the library", async () => {
    const lib = await import("../src");
    const names = leaves(MENU)
      .flatMap((node) => node.keywords ?? [])
      .filter((word) => /^Kapi[A-Z]/.test(word));
    expect(names.filter((name) => !(name in lib))).toEqual([]);
  });
});
