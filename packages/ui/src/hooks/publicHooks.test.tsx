import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { useRef, type MouseEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useBottomBarInset } from "./useBottomBarInset";
import { useGrowOrigin } from "./useGrowOrigin";
import { useHotkey } from "./useHotkey";
import { useKapiRoot } from "./kapiRoot";
import { useOnlineStatus } from "./useOnlineStatus";
import { useRangeSelect } from "./useRangeSelect";
import { useRecent } from "./useRecent";
import { useScrollCollapse } from "./useScrollCollapse";
import { VIEWPORT_INSET_BOTTOM_VAR } from "./viewportInsetLogic";

/* Hooks públicos que ningún test llamaba: un test enfocado por contrato documentado. La lógica pura
   de cada uno ya tiene su `*Logic.test.ts`; acá se prueba el cableado del hook (efectos, listeners,
   limpieza y estado entre renders). */

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.style.removeProperty(VIEWPORT_INSET_BOTTOM_VAR);
});

const rect = (r: Partial<DOMRect>): DOMRect =>
  ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    toJSON: () => ({}),
    ...r
  }) as DOMRect;

describe("useHotkey", () => {
  it("dispara con la combinación, previene el default y se calla al desmontar", () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => useHotkey("mod+k", handler));
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true });
    window.dispatchEvent(event);
    expect(handler).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
    unmount();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    expect(handler).toHaveBeenCalledOnce();
  });

  it("sin modificador no dispara mientras se escribe en un input", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("/", handler));
    const input = document.body.appendChild(document.createElement("input"));
    fireEvent.keyDown(input, { key: "/" });
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "/" });
    expect(handler).toHaveBeenCalledOnce();
    input.remove();
  });

  it("con `enabled: false` no escucha", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("mod+k", handler, { enabled: false }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("useGrowOrigin", () => {
  it("captura el centro del disparador y `clear` lo borra", () => {
    const { result } = renderHook(() => useGrowOrigin());
    expect(result.current.origin).toBeNull();
    const button = document.createElement("button");
    button.getBoundingClientRect = () => rect({ left: 10, top: 20, width: 40, height: 20 });
    act(() => result.current.capture({ currentTarget: button } as unknown as MouseEvent));
    expect(result.current.origin).toEqual({ x: 30, y: 30 });
    act(() => result.current.clear());
    expect(result.current.origin).toBeNull();
  });
});

describe("useRangeSelect", () => {
  const ids = ["a", "b", "c", "d"];

  it("Shift + toggle marca el tramo desde el ancla que dejó el último toggle", () => {
    const { result } = renderHook(() => useRangeSelect<string>());
    const first = result.current.toggle({ selected: new Set(), ids, target: "a", shift: false });
    expect([...first]).toEqual(["a"]);
    expect(result.current.anchor()).toBe("a");
    const range = result.current.toggle({ selected: first, ids, target: "c", shift: true });
    expect([...range].sort()).toEqual(["a", "b", "c"]);
  });

  it("`extend` sin ancla toma `from`, y `setAnchor(null)` la borra", () => {
    const { result, rerender } = renderHook(() => useRangeSelect<string>());
    const api = result.current;
    const out = api.extend({ selected: new Set(["b"]), ids, target: "d", from: "b" });
    expect([...out].sort()).toEqual(["b", "c", "d"]);
    api.setAnchor(null);
    expect(api.anchor()).toBeNull();
    rerender();
    expect(result.current).toBe(api);
  });
});

describe("useRecent", () => {
  it("agrega al frente, deduplica, recorta a `max` y persiste por clave", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 5, 12));
    const { result, unmount } = renderHook(() => useRecent("recientes-test", { max: 2 }));
    act(() => result.current.push({ id: "1", label: "Uno" }));
    act(() => result.current.push({ id: "2", label: "Dos" }));
    act(() => result.current.push({ id: "1", label: "Uno" }));
    act(() => result.current.push({ id: "3", label: "Tres" }));
    expect(result.current.recents.map((r) => r.id)).toEqual(["3", "1"]);
    expect(result.current.recents[0]!.at).toBe(new Date(2026, 10, 5, 12).getTime());
    unmount();

    const again = renderHook(() => useRecent("recientes-test", { max: 2 }));
    expect(again.result.current.recents.map((r) => r.id)).toEqual(["3", "1"]);
    act(() => again.result.current.remove("3"));
    expect(again.result.current.recents.map((r) => r.id)).toEqual(["1"]);
    act(() => again.result.current.clear());
    expect(again.result.current.recents).toEqual([]);
  });
});

describe("useOnlineStatus", () => {
  it("sigue los eventos `online`/`offline` de la ventana y anota cuándo cambió", () => {
    let online = true;
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current.online).toBe(true);
    act(() => {
      online = false;
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current.online).toBe(false);
    expect(typeof result.current.since).toBe("number");
    act(() => {
      online = true;
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current.online).toBe(true);
  });
});

describe("useScrollCollapse", () => {
  it("pliega cuando el centinela sale de vista y desconecta al desmontar", () => {
    let notify: ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined;
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: typeof notify) {
          notify = cb;
        }
        observe = observe;
        disconnect = disconnect;
        unobserve() {}
        takeRecords() {
          return [];
        }
      }
    );
    const { result, unmount } = renderHook(() => useScrollCollapse());
    expect(result.current.collapsed).toBe(false);
    const sentinel = document.createElement("div");
    act(() => result.current.sentinelRef(sentinel));
    expect(observe).toHaveBeenCalledWith(sentinel);
    act(() => notify?.([{ isIntersecting: false }]));
    expect(result.current.collapsed).toBe(true);
    act(() => notify?.([{ isIntersecting: true }]));
    expect(result.current.collapsed).toBe(false);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});

describe("useBottomBarInset", () => {
  it("publica en `<html>` lo que ocupa una barra al pie y lo borra al apagarse", () => {
    const bar = document.body.appendChild(document.createElement("nav"));
    bar.getBoundingClientRect = () =>
      rect({ top: window.innerHeight - 64, bottom: window.innerHeight, width: window.innerWidth });
    const root = document.documentElement;
    const { rerender } = renderHook(({ on }) => useBottomBarInset(bar, on), { initialProps: { on: true } });
    expect(root.style.getPropertyValue(VIEWPORT_INSET_BOTTOM_VAR)).toBe("64px");
    rerender({ on: false });
    expect(root.style.getPropertyValue(VIEWPORT_INSET_BOTTOM_VAR)).toBe("");
    bar.remove();
  });

  it("una barra que no está al pie no publica nada", () => {
    const bar = document.body.appendChild(document.createElement("nav"));
    bar.getBoundingClientRect = () => rect({ top: 0, bottom: 64, width: window.innerWidth });
    renderHook(() => useBottomBarInset(bar, true));
    expect(document.documentElement.style.getPropertyValue(VIEWPORT_INSET_BOTTOM_VAR)).toBe("");
    bar.remove();
  });
});

describe("useKapiRoot", () => {
  it("tras montar resuelve el `.kapi` ancestro del ancla", () => {
    let resolved: HTMLElement | null = null;
    const Probe = () => {
      const anchor = useRef<HTMLSpanElement>(null);
      resolved = useKapiRoot(anchor);
      return <span ref={anchor} />;
    };
    const { container } = render(
      <div className="kapi" data-testid="raiz">
        <Probe />
      </div>
    );
    expect(resolved).toBe(container.querySelector(".kapi"));
  });

  it("sin ancla usa el primer `.kapi` del documento, o `body` si no hay", () => {
    const { result } = renderHook(() => useKapiRoot());
    expect(result.current).toBe(document.querySelector(".kapi") ?? document.body);
  });
});
