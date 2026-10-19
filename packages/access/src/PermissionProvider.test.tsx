// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionProvider, useAccess, type AccessState } from "./context";

// Sin @testing-library: montamos con react-dom + act (habilita act fuera de un test runner de React).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: AccessState | null = null;

const Probe = () => {
  latest = useAccess();
  return null;
};

beforeEach(() => {
  container = document.createElement("div");
  root = createRoot(container);
  latest = null;
});
afterEach(() => {
  act(() => root.unmount());
});

/** Deja correr las promesas pendientes del resolver dentro de act. */
const flush = () => act(async () => {});

describe("PermissionProvider", () => {
  it("un resolve inline no vuelve a pedir permisos en cada render", async () => {
    const calls = vi.fn();
    const render = (n: number) =>
      root.render(
        <PermissionProvider
          resolve={() => {
            calls(n);
            return { permissions: ["a:x"] };
          }}
        >
          <Probe />
        </PermissionProvider>
      );
    act(() => render(1));
    await flush();
    act(() => render(2));
    act(() => render(3));
    await flush();
    expect(calls).toHaveBeenCalledTimes(1);
    expect(latest?.ready).toBe(true);
    expect(latest?.can("a:x")).toBe(true);
  });

  it("reload usa el resolve más reciente", async () => {
    let perm = "a:x";
    const render = () =>
      root.render(
        <PermissionProvider resolve={() => ({ permissions: [perm] })}>
          <Probe />
        </PermissionProvider>
      );
    act(() => render());
    await flush();
    perm = "b:y";
    act(() => render());
    act(() => latest?.reload());
    await flush();
    expect(latest?.can("b:y")).toBe(true);
    expect(latest?.can("a:x")).toBe(false);
  });

  it("si el resolver rechaza: ready pasa a true, expone el error y niega todo", async () => {
    const boom = new Error("IAM caído");
    act(() =>
      root.render(
        <PermissionProvider resolve={() => Promise.reject(boom)}>
          <Probe />
        </PermissionProvider>
      )
    );
    await flush();
    expect(latest?.ready).toBe(true);
    expect(latest?.error).toBe(boom);
    expect(latest?.can("a:x")).toBe(false);
  });

  it("si un reload falla tras una carga buena: descarta el snapshot previo y niega todo", async () => {
    const boom = new Error("IAM caído");
    let fail = false;
    act(() =>
      root.render(
        <PermissionProvider
          resolve={() => (fail ? Promise.reject(boom) : { permissions: ["a:x"], roles: ["admin"] })}
        >
          <Probe />
        </PermissionProvider>
      )
    );
    await flush();
    expect(latest?.can("a:x")).toBe(true);
    fail = true;
    act(() => latest?.reload());
    await flush();
    expect(latest?.ready).toBe(true);
    expect(latest?.error).toBe(boom);
    expect(latest?.can("a:x")).toBe(false);
    expect(latest?.canAny(["a:x"])).toBe(false);
    expect(latest?.hasRole("admin")).toBe(false);
    expect(latest?.permissions.size).toBe(0);
  });

  it("una carga buena después de un error limpia `error` y vuelve a conceder", async () => {
    const boom = new Error("IAM caído");
    let fail = true;
    act(() =>
      root.render(
        <PermissionProvider resolve={() => (fail ? Promise.reject(boom) : { permissions: ["a:x"] })}>
          <Probe />
        </PermissionProvider>
      )
    );
    await flush();
    expect(latest?.error).toBe(boom);
    fail = false;
    act(() => latest?.reload());
    await flush();
    expect(latest?.error).toBeNull();
    expect(latest?.can("a:x")).toBe(true);
  });
});
