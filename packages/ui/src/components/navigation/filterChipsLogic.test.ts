import { describe, expect, it } from "vitest";
import { activeChipIndex, chipAriaLabel, filterChipClasses, nextChipIndex } from "./filterChipsLogic";

describe("filterChipClasses", () => {
  it("usa neutral por defecto y marca el activo", () => {
    expect(filterChipClasses({}, false)).toBe("kapi-filterpill kapi-filterpill--neutral kapi-filterpill--md");
    expect(filterChipClasses({}, true)).toBe(
      "kapi-filterpill kapi-filterpill--neutral kapi-filterpill--md is-on"
    );
  });
  it("agrega tono y tamaño sm", () => {
    expect(filterChipClasses({ tone: "danger" }, false, "sm")).toBe(
      "kapi-filterpill kapi-filterpill--danger kapi-filterpill--sm"
    );
  });
  it("no emite `kapi-filterchip`, que es la clase de OTRO componente", () => {
    // `.kapi-filterchip` es el control de filtro de styles/kapi.css, y lo usan el disparador de
    // KapiDropdown, los botones de la barra de KapiTable y el buscador de PersonasListView. La
    // píldora la redeclaraba entera y le ganaba por orden del bundle, así que los tres se dibujaban
    // como píldora transparente. Que no vuelva a declararla lo cuida src/styles/cssOwnership.test.ts;
    // que no vuelva a EMITIRLA lo cuida esto.
    const emitted = filterChipClasses({ tone: "success" }, true, "sm").split(" ");
    expect(emitted).not.toContain("kapi-filterchip");
    expect(emitted).toEqual(["kapi-filterpill", "kapi-filterpill--success", "kapi-filterpill--sm", "is-on"]);
  });
});

describe("activeChipIndex", () => {
  const items = [{ id: "a" }, { id: "b" }];
  it("encuentra el índice", () => expect(activeChipIndex(items, "b")).toBe(1));
  it("cae a 0 si no existe", () => expect(activeChipIndex(items, "zzz")).toBe(0));
});

describe("nextChipIndex", () => {
  it("avanza y retrocede circularmente", () => {
    expect(nextChipIndex(2, 3, "ArrowRight")).toBe(0);
    expect(nextChipIndex(0, 3, "ArrowLeft")).toBe(2);
    expect(nextChipIndex(0, 3, "ArrowRight")).toBe(1);
  });
  it("Home y End", () => {
    expect(nextChipIndex(1, 4, "Home")).toBe(0);
    expect(nextChipIndex(1, 4, "End")).toBe(3);
  });
  it("ignora otras teclas y listas vacías", () => {
    expect(nextChipIndex(0, 3, "a")).toBeNull();
    expect(nextChipIndex(0, 0, "ArrowRight")).toBeNull();
  });
});

describe("chipAriaLabel", () => {
  it("incluye el contador si existe", () => {
    expect(chipAriaLabel({ id: "x", label: "Aprobados", count: 7 })).toBe("Aprobados 7");
    expect(chipAriaLabel({ id: "x", label: "Todos" })).toBe("Todos");
    expect(chipAriaLabel({ id: "x", label: "Ausentes", count: 0 })).toBe("Ausentes 0");
  });
});
