import { render, renderHook } from "@testing-library/react";
import { useRef, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useKapiRoot } from "./kapiRoot";
import { KapiPortalRootProvider } from "./portalRoot";

const addRoot = () => {
  const el = document.body.appendChild(document.createElement("div"));
  el.className = "kapi";
  return el;
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useKapiRoot y la raíz de portales fijada (DOM)", () => {
  it("sin ancla devuelve la raíz de KapiPortalRootProvider, no el primer .kapi del documento", () => {
    addRoot();
    const second = addRoot();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiPortalRootProvider root={second}>{children}</KapiPortalRootProvider>
    );
    const { result } = renderHook(() => useKapiRoot(), { wrapper });
    expect(result.current).toBe(second);
  });

  it("sin ancla y sin provider sigue devolviendo el primer .kapi del documento", () => {
    const first = addRoot();
    addRoot();
    const { result } = renderHook(() => useKapiRoot());
    expect(result.current).toBe(first);
  });

  it("con ancla manda el .kapi ancestro del ancla, haya o no provider", () => {
    const first = addRoot();
    const second = addRoot();
    let resolved: HTMLElement | null = null;
    const Probe = () => {
      const anchor = useRef<HTMLButtonElement>(null);
      resolved = useKapiRoot(anchor);
      return <button ref={anchor}>Ancla</button>;
    };
    render(
      <KapiPortalRootProvider root={first}>
        <Probe />
      </KapiPortalRootProvider>,
      { container: second }
    );
    expect(resolved).toBe(second);
  });
});
