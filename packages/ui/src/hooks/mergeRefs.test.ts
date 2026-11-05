import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { mergeRefs } from "./mergeRefs";

describe("mergeRefs", () => {
  it("asigna el nodo a refs objeto y función, e ignora los ausentes", () => {
    const object = createRef<string>();
    const fn = vi.fn();
    const cleanup = mergeRefs(object, fn, undefined, null)("nodo");
    expect(object.current).toBe("nodo");
    expect(fn).toHaveBeenCalledWith("nodo");
    if (typeof cleanup === "function") cleanup();
    expect(object.current).toBeNull();
    expect(fn).toHaveBeenLastCalledWith(null);
  });

  it("al limpiar usa la limpieza que devolvió un ref función en vez de llamarlo con null", () => {
    const inner = vi.fn();
    const fn = vi.fn(() => inner);
    const cleanup = mergeRefs(fn)("nodo");
    if (typeof cleanup === "function") cleanup();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
