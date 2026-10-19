// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Can, RequirePermission } from "./Can";
import { PermissionProvider } from "./context";
import type { AccessSnapshot } from "./core";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
});

/** Resolver controlado a mano: mientras no se llame `settle`, el provider queda `ready: false`. */
const deferred = () => {
  let settle!: (s: AccessSnapshot) => void;
  const promise = new Promise<AccessSnapshot>((r) => (settle = r));
  return { resolve: () => promise, settle };
};

const mount = (resolve: () => Promise<AccessSnapshot>, ui: ReactNode) =>
  act(() => root.render(<PermissionProvider resolve={resolve}>{ui}</PermissionProvider>));

const settleWith = async (settle: (s: AccessSnapshot) => void, permissions: string[]) => {
  await act(async () => settle({ permissions }));
};

describe("<Can>", () => {
  it("con `loading`: lo muestra mientras no está listo", () => {
    const d = deferred();
    mount(
      d.resolve,
      <Can do="a:x" loading="cargando" fallback="denegado">
        ok
      </Can>
    );
    expect(container.textContent).toBe("cargando");
  });

  it("con `loading`: listo y denegado muestra `fallback`", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <Can do="a:x" loading="cargando" fallback="denegado">
        ok
      </Can>
    );
    await settleWith(d.settle, []);
    expect(container.textContent).toBe("denegado");
  });

  it("con `loading`: listo y permitido muestra los hijos", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <Can do="a:x" loading="cargando" fallback="denegado">
        ok
      </Can>
    );
    await settleWith(d.settle, ["a:x"]);
    expect(container.textContent).toBe("ok");
  });

  it("sin `loading` (default): mientras carga muestra `fallback`, como antes", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <Can do="a:x" fallback="denegado">
        ok
      </Can>
    );
    expect(container.textContent).toBe("denegado");
    await settleWith(d.settle, ["a:x"]);
    expect(container.textContent).toBe("ok");
  });

  it("sin `loading` ni `fallback`: no muestra nada mientras carga", () => {
    const d = deferred();
    mount(d.resolve, <Can do="a:x">ok</Can>);
    expect(container.textContent).toBe("");
  });

  it("respeta any / all / role", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <>
        <Can any={["a:x", "b:y"]}>any</Can>
        <Can all={["a:x", "b:y"]}>all</Can>
        <Can role="admin">admin</Can>
        <Can role="editor">editor</Can>
      </>
    );
    await act(async () => d.settle({ permissions: ["a:x"], roles: ["editor"] }));
    expect(container.textContent).toBe("anyeditor");
  });
});

describe("<RequirePermission>", () => {
  it("muestra `loading` mientras no está listo", () => {
    const d = deferred();
    mount(
      d.resolve,
      <RequirePermission do="a:x" loading="cargando" fallback="denegado">
        ok
      </RequirePermission>
    );
    expect(container.textContent).toBe("cargando");
  });

  it("listo y denegado muestra `fallback`", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <RequirePermission do="a:x" loading="cargando" fallback="denegado">
        ok
      </RequirePermission>
    );
    await settleWith(d.settle, ["b:y"]);
    expect(container.textContent).toBe("denegado");
  });

  it("listo y permitido muestra los hijos", async () => {
    const d = deferred();
    mount(
      d.resolve,
      <RequirePermission do="a:x" loading="cargando" fallback="denegado">
        ok
      </RequirePermission>
    );
    await settleWith(d.settle, ["a:*"]);
    expect(container.textContent).toBe("ok");
  });
});
