import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadBlob,
  fileKind,
  fileNameFromContentDisposition,
  fileNameFromUrl,
  formatFileSize,
  isSafeFileUrl
} from "./downloadLogic";

describe("fileNameFromContentDisposition", () => {
  it("lee filename entre comillas", () => {
    expect(fileNameFromContentDisposition('attachment; filename="reporte final.pdf"')).toBe(
      "reporte final.pdf"
    );
  });

  it("lee filename sin comillas", () => {
    expect(fileNameFromContentDisposition("attachment; filename=planilla.xlsx")).toBe("planilla.xlsx");
  });

  it("filename* (RFC 5987) gana sobre filename, en cualquier orden", () => {
    expect(
      fileNameFromContentDisposition(
        "attachment; filename=\"acta.pdf\"; filename*=UTF-8''acta%20de%20examen%20%C3%B1.pdf"
      )
    ).toBe("acta de examen ñ.pdf");
    expect(
      fileNameFromContentDisposition("attachment; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf; filename=resume.pdf")
    ).toBe("résumé.pdf");
  });

  it("filename* con idioma y charset en mayúsculas o minúsculas", () => {
    expect(fileNameFromContentDisposition("attachment; FILENAME*=utf-8'es'a%C3%B1o.csv")).toBe("año.csv");
  });

  it("filename* mal codificado cae a filename", () => {
    expect(fileNameFromContentDisposition("attachment; filename*=UTF-8''%E0%A4%A; filename=ok.txt")).toBe(
      "ok.txt"
    );
  });

  it("des-escapa comillas dentro de filename", () => {
    expect(fileNameFromContentDisposition('attachment; filename="a\\"b.txt"')).toBe('a"b.txt');
  });

  it("descarta rutas: solo queda el nombre", () => {
    expect(fileNameFromContentDisposition('attachment; filename="../../etc/passwd"')).toBe("passwd");
    expect(fileNameFromContentDisposition('attachment; filename="C:\\temp\\x.pdf"')).toBe("x.pdf");
  });

  it("sin nombre, vacío o nulo devuelve null", () => {
    expect(fileNameFromContentDisposition("inline")).toBeNull();
    expect(fileNameFromContentDisposition('attachment; filename=""')).toBeNull();
    expect(fileNameFromContentDisposition("")).toBeNull();
    expect(fileNameFromContentDisposition(null)).toBeNull();
    expect(fileNameFromContentDisposition(undefined)).toBeNull();
  });
});

describe("fileKind", () => {
  it.each([
    ["application/pdf", "pdf"],
    ["application/pdf; charset=binary", "pdf"],
    ["image/png", "image"],
    ["IMAGE/JPEG", "image"],
    ["image/svg+xml", "image"],
    ["text/plain", "text"],
    ["text/plain;charset=utf-8", "text"],
    ["application/json", "text"],
    ["text/csv", "other"],
    ["text/html", "other"],
    ["application/zip", "other"],
    ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "other"]
  ] as const)("MIME %s → %s", (mime, kind) => {
    expect(fileKind(mime)).toBe(kind);
  });

  it.each([
    ["acta.PDF", "pdf"],
    ["foto.jpg", "image"],
    ["foto.jpeg", "image"],
    ["logo.webp", "image"],
    ["notas.txt", "text"],
    ["datos.json", "text"],
    ["planilla.csv", "other"],
    ["sin-extension", "other"],
    ["docs/plan.pdf", "pdf"],
    ["application/acta.pdf", "pdf"],
    ["text/notas.txt", "text"],
    ["https://x.test/files/acta.pdf?token=1#page=2", "pdf"]
  ] as const)("nombre %s → %s", (name, kind) => {
    expect(fileKind(name)).toBe(kind);
  });

  it("vacío o nulo es other", () => {
    expect(fileKind("")).toBe("other");
    expect(fileKind(null)).toBe("other");
    expect(fileKind(undefined)).toBe("other");
  });
});

describe("fileNameFromUrl", () => {
  it("toma el último segmento decodificado, sin query ni hash", () => {
    expect(fileNameFromUrl("https://x.test/files/acta%20final.pdf?token=1#p=2")).toBe("acta final.pdf");
    expect(fileNameFromUrl("/docs/plan.pdf")).toBe("plan.pdf");
  });

  it("sin segmento útil, blob: o data: devuelve null", () => {
    expect(fileNameFromUrl("https://x.test/")).toBeNull();
    expect(fileNameFromUrl("https://x.test")).toBeNull();
    expect(fileNameFromUrl("https://x.test?a=1")).toBeNull();
    expect(fileNameFromUrl("blob:https://x.test/1234-5678")).toBeNull();
    expect(fileNameFromUrl("data:text/plain,hola")).toBeNull();
    expect(fileNameFromUrl("")).toBeNull();
  });
});

describe("isSafeFileUrl", () => {
  it.each([
    ["/docs/a.pdf", true],
    ["acta.pdf", true],
    ["https://x.test/a.pdf", true],
    ["HTTP://x.test/a.pdf", true],
    ["blob:https://x.test/1", true],
    ["data:image/png;base64,AAAA", true],
    ["data:application/pdf;base64,AAAA", true],
    ["javascript:alert(1)", false],
    [" JavaScript:alert(1)", false],
    ["data:text/html,<script></script>", false],
    ["vbscript:x", false],
    ["java\tscript:alert(1)", false],
    ["java\nscript:alert(1)", false],
    ["\u0001javascript:alert(1)", false],
    ["\u0000 javascript:alert(1)", false],
    ["java\rscript:alert(1)", false],
    ["d\tata:text/html,x", false],
    ["https://x.test/a.pdf\u0001 ", true]
  ] as const)("%s → %s", (url, safe) => {
    expect(isSafeFileUrl(url)).toBe(safe);
  });
});

describe("downloadBlob", () => {
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  afterEach(() => {
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
    vi.useRealTimers();
  });

  it("hace click en un <a download> temporal, lo quita y revoca la URL después del click", () => {
    vi.useFakeTimers();
    const blob = new Blob(["hola"], { type: "text/plain" });
    const create = vi.fn(() => "blob:fake/1");
    const revoke = vi.fn();
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    const clicked: Array<{ href: string; download: string; attached: boolean }> = [];
    const onClick = (e: Event) => {
      const a = e.target as HTMLAnchorElement;
      e.preventDefault();
      clicked.push({ href: a.getAttribute("href")!, download: a.download, attached: a.isConnected });
    };
    document.addEventListener("click", onClick);
    try {
      downloadBlob(blob, "notas.txt");
    } finally {
      document.removeEventListener("click", onClick);
    }
    expect(create).toHaveBeenCalledWith(blob);
    expect(clicked).toEqual([{ href: "blob:fake/1", download: "notas.txt", attached: true }]);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:fake/1");
  });

  it("sin createObjectURL (fuera del navegador) no hace nada", () => {
    // @ts-expect-error simulamos un entorno sin la API
    URL.createObjectURL = undefined;
    expect(() => downloadBlob(new Blob(["x"]), "x.txt")).not.toThrow();
  });
});

describe("formatFileSize", () => {
  it("bytes sin decimales y unidades en base 1024 con un decimal como máximo", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1536)).toBe("1,5 KB");
    expect(formatFileSize(1024)).toBe("1 KB");
    expect(formatFileSize(23 * 1024 * 1024)).toBe("23 MB");
    expect(formatFileSize(1.2 * 1024 ** 3)).toBe("1,2 GB");
    expect(formatFileSize(3 * 1024 ** 4)).toBe("3 TB");
  });
  it("si el redondeo llega a 1024 sube de unidad", () => {
    expect(formatFileSize(1024 * 1024 - 1)).toBe("1 MB");
    expect(formatFileSize(1023)).toBe("1023 B");
  });
  it("respeta el locale", () => {
    expect(formatFileSize(1536, "en")).toBe("1.5 KB");
  });
  it("negativo, NaN o infinito → vacío", () => {
    expect(formatFileSize(-1)).toBe("");
    expect(formatFileSize(Number.NaN)).toBe("");
    expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe("");
  });
});
