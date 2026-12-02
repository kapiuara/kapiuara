import { describe, expectTypeOf, it } from "vitest";
import { KapiNavPanel } from "./KapiNavPanel";
import { KapiNavRail } from "./KapiNavRail";
import type { KapiNavNode } from "./navModel";
import { deriveNav } from "./navModelLogic";

type Id = "inicio" | "tramites" | "cerrados";
const TREE: KapiNavNode<Id>[] = [
  { id: "inicio", label: "Inicio" },
  { id: "tramites", label: "Trámites", children: [{ id: "cerrados", label: "Cerrados" }] }
];

describe("navigation model types", () => {
  it("ids come from the tree; currentId does not widen them (NoInfer)", () => {
    <KapiNavRail tree={TREE} currentId="cerrados" onSelect={(id) => expectTypeOf(id).toEqualTypeOf<Id>()} />;
    // @ts-expect-error: "nope" is not an id of the tree
    <KapiNavRail tree={TREE} currentId="nope" />;
    // @ts-expect-error: "nope" is not an id of the tree
    <KapiNavPanel tree={TREE} currentId="nope" />;
  });

  it("deriveNav keeps the id type of the tree", () => {
    const nav = deriveNav(TREE, "cerrados");
    expectTypeOf(nav.leafId).toEqualTypeOf<Id | null>();
    expectTypeOf(nav.panel).toEqualTypeOf<KapiNavNode<Id> | null>();
  });
});
