import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePersistentState } from "./usePersistentState";

afterEach(() => localStorage.clear());

describe("usePersistentState namespace", () => {
  it("sin namespace la clave queda tal cual (compatibilidad)", () => {
    const { result } = renderHook(() => usePersistentState("tabla:cols", 1));
    act(() => result.current[1](2));
    expect(JSON.parse(localStorage.getItem("tabla:cols")!)).toEqual({ v: 1, data: 2 });
  });

  it("con namespace la clave es `${namespace}:${key}`", () => {
    localStorage.setItem("gestion:cols", JSON.stringify({ v: 1, data: { a: true } }));
    const { result } = renderHook(() =>
      usePersistentState<Record<string, boolean>>("cols", {}, { namespace: "gestion" })
    );
    expect(result.current[0]).toEqual({ a: true });
    act(() => result.current[1]({ b: true }));
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toEqual({ b: true });
    expect(localStorage.getItem("cols")).toBeNull();
  });

  it("dos namespaces con la misma clave no se pisan", () => {
    const a = renderHook(() => usePersistentState("cols", 0, { namespace: "gestion" }));
    const b = renderHook(() => usePersistentState("cols", 0, { namespace: "tramites" }));
    act(() => a.result.current[1](1));
    act(() => b.result.current[1](2));
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toBe(1);
    expect(JSON.parse(localStorage.getItem("tramites:cols")!).data).toBe(2);
  });

  // Comportamiento previo (no cambia acá): clear borra y el efecto vuelve a guardar el inicial.
  it("clear vuelve al valor inicial en la clave namespaced", () => {
    const { result } = renderHook(() => usePersistentState("cols", 0, { namespace: "gestion" }));
    act(() => result.current[1](5));
    act(() => result.current[2].clear());
    expect(result.current[0]).toBe(0);
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toBe(0);
  });

  it("key null sigue siendo memoria pura aunque haya namespace", () => {
    const { result } = renderHook(() => usePersistentState<number>(null, 0, { namespace: "gestion" }));
    act(() => result.current[1](3));
    expect(result.current[0]).toBe(3);
    expect(localStorage.length).toBe(0);
  });
});

describe("usePersistentState: storage format without the new options", () => {
  it("reads and writes today's envelope byte for byte (stored preferences keep working)", () => {
    localStorage.setItem("prefs", '{"v":1,"data":{"dense":true}}');
    const { result } = renderHook(() => usePersistentState("prefs", { dense: false }));
    expect(result.current[0]).toEqual({ dense: true });
    expect(localStorage.getItem("prefs")).toBe('{"v":1,"data":{"dense":true}}');
    act(() => result.current[1]({ dense: false }));
    expect(localStorage.getItem("prefs")).toBe('{"v":1,"data":{"dense":false}}');
  });

  it("still discards a different numeric version, as before", () => {
    localStorage.setItem("prefs", '{"v":1,"data":"old"}');
    const { result } = renderHook(() => usePersistentState("prefs", "new", { version: 2 }));
    expect(result.current[0]).toBe("new");
    expect(localStorage.getItem("prefs")).toBe('{"v":2,"data":"new"}');
  });
});

describe("usePersistentState: expiry, version fingerprint and validation", () => {
  type Draft = { answer: string };
  const INITIAL: Draft = { answer: "" };
  const isDraft = (value: unknown): value is Draft =>
    typeof value === "object" && value !== null && typeof (value as Draft).answer === "string";
  const removed = () => vi.spyOn(Storage.prototype, "removeItem");

  afterEach(() => vi.restoreAllMocks());

  it("maxAge: stores the timestamp and returns a fresh value", () => {
    let now = 1000;
    const { result } = renderHook(() =>
      usePersistentState("draft", INITIAL, { maxAge: 500, now: () => now })
    );
    act(() => result.current[1]({ answer: "a" }));
    expect(localStorage.getItem("draft")).toBe('{"v":1,"data":{"answer":"a"},"t":1000}');
    now = 1500;
    const again = renderHook(() => usePersistentState("draft", INITIAL, { maxAge: 500, now: () => now }));
    expect(again.result.current[0]).toEqual({ answer: "a" });
    // Mounting does not renew the timestamp: the age counts from the last change.
    expect(localStorage.getItem("draft")).toBe('{"v":1,"data":{"answer":"a"},"t":1000}');
  });

  it("maxAge: discards an expired value, removes the key and reports `expired`", () => {
    localStorage.setItem("draft", '{"v":1,"data":{"answer":"a"},"t":1000}');
    const remove = removed();
    const onDiscard = vi.fn();
    const { result } = renderHook(() =>
      usePersistentState("draft", INITIAL, { maxAge: 500, now: () => 1501, onDiscard })
    );
    expect(result.current[0]).toEqual(INITIAL);
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("expired");
    expect(remove).toHaveBeenCalledWith("draft");
    // The stale value is gone; what is stored now is the initial value, stamped at the discard.
    expect(localStorage.getItem("draft")).toBe('{"v":1,"data":{"answer":""},"t":1501}');
  });

  it("maxAge: a value from the old format stays valid and expires maxAge after its first read", () => {
    localStorage.setItem("draft", '{"v":1,"data":{"answer":"old"}}');
    const onDiscard = vi.fn();
    const first = renderHook(() =>
      usePersistentState("draft", INITIAL, { maxAge: 500, now: () => 9000, onDiscard })
    );
    expect(first.result.current[0]).toEqual({ answer: "old" });
    expect(onDiscard).not.toHaveBeenCalled();
    expect(localStorage.getItem("draft")).toBe('{"v":1,"data":{"answer":"old"},"t":9000}');
    first.unmount();
    const later = renderHook(() =>
      usePersistentState("draft", INITIAL, { maxAge: 500, now: () => 9501, onDiscard })
    );
    expect(later.result.current[0]).toEqual(INITIAL);
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("expired");
  });

  it("version: a different fingerprint discards the value and reports `version`", () => {
    localStorage.setItem("draft", '{"v":"form-1","data":{"answer":"a"}}');
    const remove = removed();
    const onDiscard = vi.fn();
    const { result } = renderHook(() =>
      usePersistentState("draft", INITIAL, { version: "form-2", onDiscard })
    );
    expect(result.current[0]).toEqual(INITIAL);
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("version");
    expect(remove).toHaveBeenCalledWith("draft");
    expect(localStorage.getItem("draft")).toBe('{"v":"form-2","data":{"answer":""}}');
  });

  it("version: the same text fingerprint keeps the value", () => {
    localStorage.setItem("draft", '{"v":"form-1","data":{"answer":"a"}}');
    const onDiscard = vi.fn();
    const { result } = renderHook(() =>
      usePersistentState("draft", INITIAL, { version: "form-1", onDiscard })
    );
    expect(result.current[0]).toEqual({ answer: "a" });
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("validate: a stored value with another shape is discarded, never returned", () => {
    localStorage.setItem("draft", '{"v":1,"data":{"answer":7}}');
    const remove = removed();
    const onDiscard = vi.fn();
    const { result } = renderHook(() =>
      usePersistentState("draft", INITIAL, { validate: isDraft, onDiscard })
    );
    expect(result.current[0]).toEqual(INITIAL);
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("invalid");
    expect(remove).toHaveBeenCalledWith("draft");
    expect(localStorage.getItem("draft")).toBe('{"v":1,"data":{"answer":""}}');
  });

  it("onDiscard: corrupt JSON reports `parse`; an empty key reports nothing", () => {
    const onDiscard = vi.fn();
    renderHook(() => usePersistentState("empty", INITIAL, { onDiscard }));
    expect(onDiscard).not.toHaveBeenCalled();
    localStorage.setItem("draft", "{no json");
    const { result } = renderHook(() => usePersistentState("draft", INITIAL, { onDiscard }));
    expect(result.current[0]).toEqual(INITIAL);
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("parse");
  });

  it("onDiscard: fires once under StrictMode", () => {
    localStorage.setItem("draft", '{"v":1,"data":{"answer":7}}');
    const onDiscard = vi.fn();
    renderHook(() => usePersistentState("draft", INITIAL, { validate: isDraft, onDiscard }), {
      wrapper: StrictMode
    });
    expect(onDiscard).toHaveBeenCalledExactlyOnceWith("invalid");
  });

  it("the setter keeps its identity between renders", () => {
    const { result, rerender } = renderHook(() => usePersistentState("draft", INITIAL, { maxAge: 500 }));
    const setter = result.current[1];
    act(() => setter((draft) => ({ answer: `${draft.answer}x` })));
    rerender();
    expect(result.current[1]).toBe(setter);
    expect(result.current[0]).toEqual({ answer: "x" });
  });
});
