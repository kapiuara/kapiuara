import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useObjectUrl } from "./useObjectUrl";

const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
let counter = 0;
const create = vi.fn(() => `blob:fake/${++counter}`);
const revoke = vi.fn();

beforeEach(() => {
  counter = 0;
  create.mockClear();
  revoke.mockClear();
  URL.createObjectURL = create;
  URL.revokeObjectURL = revoke;
});
afterEach(() => {
  URL.createObjectURL = original.create;
  URL.revokeObjectURL = original.revoke;
});

describe("useObjectUrl", () => {
  it("null o undefined devuelve null sin crear URLs", () => {
    const { result, rerender } = renderHook(({ source }) => useObjectUrl(source), {
      initialProps: { source: null as Blob | null | undefined }
    });
    expect(result.current).toBeNull();
    rerender({ source: undefined });
    expect(result.current).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("crea una URL para el Blob y la revoca al cambiar de Blob y al desmontar", () => {
    const a = new Blob(["a"]);
    const b = new Blob(["b"]);
    const { result, rerender, unmount } = renderHook(({ source }) => useObjectUrl(source), {
      initialProps: { source: a as Blob | null }
    });
    expect(result.current).toBe("blob:fake/1");
    expect(create).toHaveBeenLastCalledWith(a);

    rerender({ source: b });
    expect(revoke).toHaveBeenCalledWith("blob:fake/1");
    expect(result.current).toBe("blob:fake/2");

    rerender({ source: null });
    expect(revoke).toHaveBeenCalledWith("blob:fake/2");
    expect(result.current).toBeNull();

    rerender({ source: a });
    const last = result.current;
    unmount();
    expect(revoke).toHaveBeenLastCalledWith(last);
  });

  it("el mismo Blob en otro render no recrea la URL", () => {
    const a = new Blob(["a"]);
    const { result, rerender } = renderHook(({ source }) => useObjectUrl(source), {
      initialProps: { source: a }
    });
    rerender({ source: a });
    expect(create).toHaveBeenCalledTimes(1);
    expect(result.current).toBe("blob:fake/1");
  });
});
