import { describe, expect, it, vi } from "vitest";
import { unsavedGuardHandler } from "./useUnsavedGuard";

describe("unsavedGuardHandler", () => {
  it("cancela el evento y fija returnValue vacío", () => {
    const e = { preventDefault: vi.fn(), returnValue: undefined as unknown };
    expect(unsavedGuardHandler(e)).toBe("");
    expect(e.preventDefault).toHaveBeenCalledOnce();
    expect(e.returnValue).toBe("");
  });
});
