import { act } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { useScrollCollapse } from "./useScrollCollapse";

const Page = ({ overflowY }: { overflowY?: "visible" | "auto" }) => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const { sentinelRef } = useScrollCollapse({ root: overflowY ? root : null });
  return (
    <div ref={setRoot} style={{ overflowY }}>
      <div ref={sentinelRef} />
    </div>
  );
};

describe("useScrollCollapse · aviso de un contenedor que no scrollea", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("avisa una sola vez", () => {
    const { rerender } = renderKapi(<Page overflowY="visible" />);
    act(() => rerender(<Page overflowY="visible" />));
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("no scrollea"));
  });

  it("no avisa con un contenedor que scrollea ni sin contenedor", () => {
    renderKapi(<Page overflowY="auto" />);
    renderKapi(<Page />);
    expect(console.warn).not.toHaveBeenCalled();
  });
});
