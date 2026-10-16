import { describe, expect, it } from "vitest";
import { formatFileSize, isActivationKey, mergeFiles, removeFileAt } from "./fileUploadLogic";

const f = (name: string, size = 1024) => new File([new Uint8Array(size)], name);

describe("mergeFiles", () => {
  it("multiple agrega al final", () => {
    const a = f("a"),
      b = f("b"),
      c = f("c");
    expect(mergeFiles([a], [b, c], true)).toEqual([a, b, c]);
  });
  it("single reemplaza y se queda con el primero", () => {
    const a = f("a"),
      b = f("b"),
      c = f("c");
    expect(mergeFiles([a], [b, c], false)).toEqual([b]);
  });
  it("single con selección vacía vacía la lista", () => {
    expect(mergeFiles([f("a")], [], false)).toEqual([]);
  });
});

describe("removeFileAt", () => {
  it("quita por posición sin mutar", () => {
    const list = [f("a"), f("b"), f("c")];
    const out = removeFileAt(list, 1);
    expect(out.map((x) => x.name)).toEqual(["a", "c"]);
    expect(list).toHaveLength(3);
  });
});

describe("formatFileSize / isActivationKey", () => {
  it("formatea en KB", () => {
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(0)).toBe("0 KB");
  });
  it("Enter y Espacio activan; el resto no", () => {
    expect(isActivationKey("Enter")).toBe(true);
    expect(isActivationKey(" ")).toBe(true);
    expect(isActivationKey("a")).toBe(false);
  });
});
