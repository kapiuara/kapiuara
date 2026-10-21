import { describe, expect, it } from "vitest";
import { fileItemKind, fileMetaParts } from "./fileItemLogic";

describe("fileItemKind", () => {
  it("usa el MIME cuando lo reconoce", () => {
    expect(fileItemKind("application/pdf", "sin-extension")).toBe("pdf");
    expect(fileItemKind("image/png", "foto")).toBe("image");
  });
  it("si el MIME no sirve (vacío o genérico) cae al nombre", () => {
    expect(fileItemKind(undefined, "acta.pdf")).toBe("pdf");
    expect(fileItemKind("application/octet-stream", "foto.jpg")).toBe("image");
    expect(fileItemKind("", "planilla.xlsx")).toBe("other");
  });
});

describe("fileMetaParts", () => {
  it("detalles, tamaño y fecha en ese orden, sin los vacíos", () => {
    expect(fileMetaParts(["DNI", null, "", false, "Ana"], "1,5 KB", "12 mar 2026")).toEqual([
      "DNI",
      "Ana",
      "1,5 KB",
      "12 mar 2026"
    ]);
  });
  it("sin nada → lista vacía (no se pinta la línea)", () => {
    expect(fileMetaParts(undefined, "", "")).toEqual([]);
  });
});
