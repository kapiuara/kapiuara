import { describe, expect, it } from "vitest";
import {
  filesOf,
  formatFileSize,
  isActivationKey,
  itemFromFile,
  itemProgress,
  matchesAccept,
  mergeFiles,
  removeFileAt,
  statusAnnouncement
} from "./fileUploadLogic";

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

describe("formatFileSize sub-KB", () => {
  it("muestra al menos 1 KB para archivos no vacíos", () => {
    expect(formatFileSize(10)).toBe("1 KB");
  });
});

describe("matchesAccept", () => {
  const f = (name: string, type: string) => ({ name, type });
  it("sin accept acepta todo", () => {
    expect(matchesAccept(f("a.xyz", ""), undefined)).toBe(true);
    expect(matchesAccept(f("a.xyz", ""), " ")).toBe(true);
  });
  it("extensión (case-insensitive)", () => {
    expect(matchesAccept(f("A.PDF", ""), ".pdf,.png")).toBe(true);
    expect(matchesAccept(f("a.exe", ""), ".pdf,.png")).toBe(false);
  });
  it("MIME exacto y wildcard", () => {
    expect(matchesAccept(f("a", "image/png"), "image/*")).toBe(true);
    expect(matchesAccept(f("a", "text/plain"), "image/*")).toBe(false);
    expect(matchesAccept(f("a", "application/pdf"), "application/pdf")).toBe(true);
  });
});

describe("upload items", () => {
  const labels = { done: "Subido", failed: "No se pudo subir" };
  it("itemFromFile keeps the File and copies name and size", () => {
    const file = f("a.pdf", 2048);
    expect(itemFromFile(file, "x1")).toEqual({ id: "x1", name: "a.pdf", size: 2048, file });
  });
  it("filesOf returns only the real Files, in order", () => {
    const a = f("a"),
      b = f("b");
    expect(filesOf([itemFromFile(a, "1"), { id: "r", name: "restored.pdf" }, itemFromFile(b, "2")])).toEqual([
      a,
      b
    ]);
  });
  it("itemProgress: the item wins, the legacy function never draws on a finished or failed item", () => {
    expect(itemProgress({ id: "1", name: "a" }, 40)).toBe(40);
    expect(itemProgress({ id: "1", name: "a" }, undefined)).toBeUndefined();
    expect(itemProgress({ id: "1", name: "a", status: "uploading", progress: 10 }, 40)).toBe(10);
    expect(itemProgress({ id: "1", name: "a", status: "uploading", progress: 0 }, 40)).toBe(0);
    expect(itemProgress({ id: "1", name: "a", status: "uploading" }, 40)).toBe(40);
    expect(itemProgress({ id: "1", name: "a", status: "done", progress: 10 }, 40)).toBeUndefined();
    expect(itemProgress({ id: "1", name: "a", status: "error" }, 40)).toBeUndefined();
  });
  it("statusAnnouncement speaks only for done and error", () => {
    expect(statusAnnouncement({ id: "1", name: "a.pdf" }, labels)).toBe("");
    expect(statusAnnouncement({ id: "1", name: "a.pdf", status: "uploading" }, labels)).toBe("");
    expect(statusAnnouncement({ id: "1", name: "a.pdf", status: "done" }, labels)).toBe("Subido: a.pdf");
    expect(statusAnnouncement({ id: "1", name: "a.pdf", status: "error" }, labels)).toBe(
      "No se pudo subir a.pdf"
    );
    expect(
      statusAnnouncement({ id: "1", name: "a.pdf", status: "error", error: "Sin conexión" }, labels)
    ).toBe("No se pudo subir a.pdf: Sin conexión");
  });
});
