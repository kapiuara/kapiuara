import { describe, expect, it } from "vitest";
import { diffFileList, restoredFiles, withFile, withoutFiles } from "./fileLogic";

const a = { name: "a" };
const b = { name: "b" };
const c = { name: "c" };
const dataA = { id: "1", name: "a.pdf" };
const dataB = { id: "2", name: "b.pdf" };

describe("diffFileList", () => {
  it("separa lo nuevo de lo que se quitó", () => {
    const known = new Map([
      [a, dataA],
      [b, dataB]
    ]);
    expect(diffFileList([b, c], known, new Set())).toEqual({ added: [c], removed: [dataA] });
  });

  it("lo que ya se está subiendo no se sube otra vez", () => {
    expect(diffFileList([a, b], new Map(), new Set([a]))).toEqual({ added: [b], removed: [] });
  });
});

describe("withFile / withoutFiles", () => {
  it("agrega, y con un solo lugar reemplaza", () => {
    expect(withFile([dataA], dataB, 3)).toEqual([dataA, dataB]);
    expect(withFile([dataA], dataB, 1)).toEqual([dataB]);
    expect(withFile([dataA], { ...dataA, name: "otro.pdf" }, 3)).toEqual([{ id: "1", name: "otro.pdf" }]);
  });

  it("quita por id", () => {
    expect(withoutFiles([dataA, dataB], ["1"])).toEqual([dataB]);
  });
});

describe("restoredFiles", () => {
  it("son los de la respuesta que el control no conoce", () => {
    expect(restoredFiles([dataA, dataB], new Map([[a, dataA]]))).toEqual([dataB]);
    expect(restoredFiles([dataA], new Map())).toEqual([dataA]);
  });
});
