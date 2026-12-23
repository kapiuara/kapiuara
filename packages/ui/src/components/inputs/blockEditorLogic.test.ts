import { describe, expect, it } from "vitest";
import {
  firstNewError,
  insertBlock,
  lastRemoved,
  moveBlock,
  newBlockId,
  type KapiBlock
} from "./blockEditorLogic";

const list = (ids: string): KapiBlock[] => [...ids].map((id) => ({ id, type: "text" }));
const ids = (blocks: readonly KapiBlock[]) => blocks.map(({ id }) => id).join("");
const x: KapiBlock = { id: "x", type: "text" };

describe("insertBlock", () => {
  it.each([
    [undefined, "abx"],
    [null, "xab"],
    ["a", "axb"],
    ["b", "abx"],
    ["gone", "abx"]
  ])("after %s", (after, expected) => {
    expect(ids(insertBlock(list("ab"), x, after))).toBe(expected);
  });
});

describe("moveBlock", () => {
  it("swaps with its neighbour and keeps the list at the ends", () => {
    expect(ids(moveBlock(list("abc"), "b", -1))).toBe("bac");
    expect(ids(moveBlock(list("abc"), "b", 1))).toBe("acb");
    const blocks = list("abc");
    expect(moveBlock(blocks, "a", -1)).toBe(blocks);
    expect(moveBlock(blocks, "c", 1)).toBe(blocks);
    expect(moveBlock(blocks, "gone", 1)).toBe(blocks);
  });
});

describe("lastRemoved", () => {
  const entry = (id: string, rest: string) => ({
    block: { id, type: "text" },
    after: null,
    rest: new Set(rest)
  });

  it("is the last one that is really gone from the list", () => {
    const removed = [entry("a", "bc"), entry("b", "c")];
    expect(lastRemoved(removed, list("c"))?.block.id).toBe("b");
    // The app rejected the second one, or it was brought back.
    expect(lastRemoved(removed, list("bc"))?.block.id).toBe("a");
    expect(lastRemoved(removed, list("abc"))).toBeUndefined();
  });

  it("does not offer a block of another document", () => {
    expect(lastRemoved([entry("a", "bc")], list("yz"))).toBeUndefined();
    expect(lastRemoved([entry("a", "")], [])?.block.id).toBe("a");
    expect(lastRemoved([entry("a", "")], list("yz"))).toBeUndefined();
  });
});

describe("firstNewError", () => {
  const error = (blockId: string, message = "Falta") => ({ blockId, message });

  it("is the first block, in the order of the list, with an error it did not have", () => {
    expect(firstNewError([error("c"), error("b")], [], list("abc"))).toBe("b");
    expect(firstNewError([error("b"), error("c")], [error("b")], list("abc"))).toBe("c");
    expect(firstNewError([error("b", "Otro")], [error("b")], list("abc"))).toBe("b");
    expect(firstNewError([error("b")], [error("b")], list("abc"))).toBeUndefined();
    expect(firstNewError([error("gone")], [], list("abc"))).toBeUndefined();
  });
});

it("newBlockId gives an id that is not in the list", () => {
  const id = newBlockId(list("ab"));
  expect(id).toMatch(/^[a-z0-9]+$/);
  expect(newBlockId([])).not.toBe(id);
});
