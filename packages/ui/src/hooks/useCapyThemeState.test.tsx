import { act, useState, type Dispatch, type SetStateAction } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { useCapyThemeState, type CapyThemeState } from "./useCapyTheme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monta un probe que guarda cada valor devuelto por el hook; `bump` fuerza un re-render del dueño. */
const mountProbe = () => {
  const seen: CapyThemeState[] = [];
  let bump: Dispatch<SetStateAction<number>> = () => {};
  const Probe = () => {
    const [, setTick] = useState(0);
    bump = setTick;
    seen.push(useCapyThemeState());
    return null;
  };
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(<Probe />));
  return { seen, bump: () => act(() => bump((n) => n + 1)), unmount: () => act(() => root.unmount()) };
};

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("useCapyThemeState", () => {
  it("returns the same object across re-renders when nothing changed (stable context value)", () => {
    const probe = mountProbe();
    probe.bump();
    const [first, last] = [probe.seen[0], probe.seen[probe.seen.length - 1]];
    expect(probe.seen.length).toBeGreaterThan(1);
    expect(last).toBe(first);
    probe.unmount();
  });

  it("returns a new object when a value changes", () => {
    const probe = mountProbe();
    const first = probe.seen[probe.seen.length - 1]!;
    act(() => first.setAccent("#ff0000"));
    const last = probe.seen[probe.seen.length - 1]!;
    expect(last).not.toBe(first);
    expect(last.accent).toBe("#ff0000");
    probe.unmount();
  });
});
