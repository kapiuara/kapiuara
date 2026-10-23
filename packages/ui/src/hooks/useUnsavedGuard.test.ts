import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { unsavedGuardHandler, useUnsavedGuard } from "./useUnsavedGuard";

describe("unsavedGuardHandler", () => {
  it("cancela el evento y fija returnValue vacío", () => {
    const e = { preventDefault: vi.fn(), returnValue: undefined as unknown };
    expect(unsavedGuardHandler(e)).toBe("");
    expect(e.preventDefault).toHaveBeenCalledOnce();
    expect(e.returnValue).toBe("");
  });
});

describe("useUnsavedGuard dialogProps", () => {
  it("sigue el contrato de KapiuaraConfirm: onClose es quedarse y onConfirm es salir", () => {
    const { result } = renderHook(() => useUnsavedGuard(true));
    const { dialogProps, onStay, onLeave } = result.current;
    expect(dialogProps.onClose).toBe(onStay);
    expect(dialogProps.onConfirm).toBe(onLeave);
    expect(dialogProps).not.toHaveProperty("onCancel");
  });
});
