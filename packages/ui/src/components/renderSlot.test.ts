import { describe, expect, it, vi } from "vitest";
import { chainHandlers, mergeSlotProps } from "./renderSlot";

describe("chainHandlers", () => {
  it("corre los dos, primero el del consumidor", () => {
    const orden: string[] = [];
    const chain = chainHandlers(
      () => orden.push("consumidor"),
      () => orden.push("interno")
    )!;
    chain({});
    expect(orden).toEqual(["consumidor", "interno"]);
  });

  it("si el consumidor frena el evento, el interno no corre", () => {
    // Es la misma regla que ya rige para `{...rest}`: `preventDefault` saltea el comportamiento
    // interno. Sin esto, `render` estrenaría una filosofía distinta del resto de la librería.
    const interno = vi.fn();
    chainHandlers((e) => ((e as { defaultPrevented: boolean }).defaultPrevented = true), interno)!({
      defaultPrevented: false
    });
    expect(interno).not.toHaveBeenCalled();
  });

  it("con uno solo, devuelve ese", () => {
    const solo = vi.fn();
    expect(chainHandlers(undefined, solo)).toBe(solo);
    expect(chainHandlers(solo, undefined)).toBe(solo);
    expect(chainHandlers(undefined, undefined)).toBeUndefined();
  });
});

describe("mergeSlotProps", () => {
  it("une las clases: primero la del componente", () => {
    const r = mergeSlotProps({ className: "kapi-btn kapi-btn--md" }, { className: "mia" });
    expect(r["className"]).toBe("kapi-btn kapi-btn--md mia");
  });

  it("funde los estilos y en un choque gana el consumidor", () => {
    const r = mergeSlotProps({ style: { color: "red", margin: 4 } }, { style: { color: "blue" } });
    expect(r["style"]).toEqual({ color: "blue", margin: 4 });
  });

  it("encadena los handlers en vez de pisarlos", () => {
    const orden: string[] = [];
    const r = mergeSlotProps(
      { onClick: () => orden.push("interno") },
      { onClick: () => orden.push("consumidor") }
    );
    (r["onClick"] as (e: unknown) => void)({});
    expect(orden).toEqual(["consumidor", "interno"]);
  });

  it("en el resto gana el consumidor", () => {
    expect(mergeSlotProps({ id: "propio" }, { id: "mio" })["id"]).toBe("mio");
  });

  it("lo que el componente necesita para funcionar NO se puede pisar", () => {
    // Sin esto, un `render` descuidado convierte un control accesible en algo mudo y nada avisa.
    const r = mergeSlotProps(
      { role: "button" },
      { role: "presentation", "aria-expanded": false },
      { role: "button", "aria-expanded": true }
    );
    expect(r["role"]).toBe("button");
    expect(r["aria-expanded"]).toBe(true);
  });

  it("una `fija` en `undefined` no borra lo que ya se fusionó", () => {
    // Pasó de verdad: un `onClick: undefined` en las fijas (porque el botón no estaba apagado)
    // tiraba los dos handlers que `mergeSlotProps` acababa de encadenar.
    const visto: string[] = [];
    const r = mergeSlotProps(
      { onClick: () => visto.push("interno") },
      { onClick: () => visto.push("consumidor") },
      { onClick: undefined, role: "link" }
    );
    (r["onClick"] as (e: unknown) => void)({});
    expect(visto).toEqual(["consumidor", "interno"]);
    expect(r["role"]).toBe("link");
  });

  it("no confunde una prop que empieza con `on` pero no es handler", () => {
    const r = mergeSlotProps({ once: "a" }, { once: "b" });
    expect(r["once"]).toBe("b");
  });

  it("sin props del consumidor devuelve las propias", () => {
    expect(mergeSlotProps({ className: "kapi-btn kapi-btn--md", id: "x" }, {})).toEqual({
      className: "kapi-btn kapi-btn--md",
      id: "x"
    });
  });
});
