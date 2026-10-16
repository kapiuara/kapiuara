import { describe, expect, it } from "vitest";
import {
  EMPTY_STACK,
  createStackStore,
  depthOf,
  levelOf,
  panelsReducer,
  phaseReducer,
  pushTransform,
  stackReducer,
  topOpenId,
  type OffcanvasPhase,
  type PanelEntry,
  type StackState
} from "./offcanvasStack";

const build = (...ids: string[]): StackState =>
  ids.reduce((s, id) => stackReducer(s, { type: "add", id }), EMPTY_STACK);

describe("stackReducer", () => {
  it("add es idempotente y conserva el orden de apertura", () => {
    const s = build("a", "b");
    expect(s.map((e) => e.id)).toEqual(["a", "b"]);
    expect(stackReducer(s, { type: "add", id: "a" })).toBe(s);
  });
  it("mark y remove sobre id desconocido no cambian la referencia", () => {
    const s = build("a");
    expect(stackReducer(s, { type: "mark", id: "x", state: "closing" })).toBe(s);
    expect(stackReducer(s, { type: "remove", id: "x" })).toBe(s);
    expect(stackReducer(s, { type: "mark", id: "a", state: "open" })).toBe(s);
  });
  it("remove quita el panel", () => {
    expect(stackReducer(build("a", "b"), { type: "remove", id: "a" }).map((e) => e.id)).toEqual(["b"]);
  });
});

describe("depthOf / levelOf", () => {
  it("cuenta paneles abiertos por encima", () => {
    const s = build("a", "b", "c");
    expect(depthOf(s, "a")).toBe(2);
    expect(depthOf(s, "b")).toBe(1);
    expect(depthOf(s, "c")).toBe(0);
    expect(levelOf(s, "b")).toBe(1);
  });
  it("un hijo cerrándose ya no empuja al padre", () => {
    const s = stackReducer(build("a", "b"), { type: "mark", id: "b", state: "closing" });
    expect(depthOf(s, "a")).toBe(0);
  });
  it("id desconocido → 0 / -1", () => {
    expect(depthOf(build("a"), "z")).toBe(0);
    expect(levelOf(build("a"), "z")).toBe(-1);
  });
});

describe("pushTransform", () => {
  it("depth 0 = sin transformar", () => expect(pushTransform(0)).toEqual({ scale: 1, translateX: 0 }));
  it("escala y corrimiento por nivel", () => {
    expect(pushTransform(1, 0.04, 16)).toEqual({ scale: 0.96, translateX: -16 });
    expect(pushTransform(2, 0.04, 16)).toEqual({ scale: 0.92, translateX: -32 });
  });
  it("tiene piso de escala y tope de ratio", () => {
    expect(pushTransform(50, 0.04, 16).scale).toBe(0.8);
    expect(pushTransform(1, 5, 0)).toEqual({ scale: 0.8, translateX: 0 });
  });
  it("sanea entradas inválidas", () => {
    expect(pushTransform(-3)).toEqual({ scale: 1, translateX: 0 });
    expect(pushTransform(1, Number.NaN, Number.NaN)).toEqual({ scale: 0.96, translateX: -16 });
  });
});

describe("phaseReducer", () => {
  const run = (start: OffcanvasPhase, ...events: Parameters<typeof phaseReducer>[1][]) =>
    events.reduce(phaseReducer, start);

  it("ciclo completo", () => {
    expect(run("unmounted", "open")).toBe("enter");
    expect(run("unmounted", "open", "entered")).toBe("open");
    expect(run("unmounted", "open", "entered", "close")).toBe("exit");
    expect(run("unmounted", "open", "entered", "close", "exited")).toBe("unmounted");
  });
  it("cerrar antes de mostrarse desmonta directo", () =>
    expect(run("unmounted", "open", "close")).toBe("unmounted"));
  it("reabrir durante la salida vuelve a open", () => expect(run("exit", "open")).toBe("open"));
  it("eventos fuera de fase se ignoran", () => {
    expect(run("unmounted", "entered")).toBe("unmounted");
    expect(run("unmounted", "close")).toBe("unmounted");
    expect(run("open", "exited")).toBe("open");
    expect(run("open", "open")).toBe("open");
  });
});

describe("panelsReducer", () => {
  type P = PanelEntry<string>;
  const pushed = (...ids: string[]): readonly P[] =>
    ids.reduce<readonly P[]>((s, id) => panelsReducer(s, { type: "push", id, config: id }), []);

  it("push apila abiertos y no duplica ids", () => {
    const s = pushed("a", "b");
    expect(s.map((p) => [p.id, p.open])).toEqual([
      ["a", true],
      ["b", true]
    ]);
    expect(panelsReducer(s, { type: "push", id: "a", config: "x" })).toBe(s);
  });
  it("cerrar un panel cierra también los de arriba, no los de abajo", () => {
    const s = panelsReducer(pushed("a", "b", "c"), { type: "close", id: "b" });
    expect(s.map((p) => p.open)).toEqual([true, false, false]);
  });
  it("close sobre ya cerrado / desconocido es no-op", () => {
    const s = panelsReducer(pushed("a", "b"), { type: "close", id: "b" });
    expect(panelsReducer(s, { type: "close", id: "b" })).toBe(s);
    expect(panelsReducer(s, { type: "close", id: "zzz" })).toBe(s);
  });
  it("closeAll y remove", () => {
    const s = panelsReducer(pushed("a", "b"), { type: "closeAll" });
    expect(s.every((p) => !p.open)).toBe(true);
    expect(panelsReducer(s, { type: "closeAll" })).toBe(s);
    expect(panelsReducer(s, { type: "remove", id: "a" }).map((p) => p.id)).toEqual(["b"]);
  });
  it("topOpenId devuelve el abierto más alto", () => {
    const s = panelsReducer(pushed("a", "b", "c"), { type: "close", id: "c" });
    expect(topOpenId(s)).toBe("b");
    expect(topOpenId([])).toBeUndefined();
  });
});

describe("createStackStore", () => {
  it("notifica sólo si el estado cambia", () => {
    const store = createStackStore();
    let calls = 0;
    const off = store.subscribe(() => {
      calls += 1;
    });
    store.dispatch({ type: "add", id: "a" });
    store.dispatch({ type: "add", id: "a" });
    expect(calls).toBe(1);
    expect(store.getSnapshot()).toHaveLength(1);
    off();
    store.dispatch({ type: "remove", id: "a" });
    expect(calls).toBe(1);
    expect(store.getServerSnapshot()).toBe(EMPTY_STACK);
  });
});

describe("ciclo StrictMode (mount → cleanup → re-mount)", () => {
  it("el registro queda sin entradas fantasma y con un único panel", () => {
    const store = createStackStore();
    store.dispatch({ type: "add", id: "a" }); // 1er efecto
    store.dispatch({ type: "remove", id: "a" }); // cleanup simulado
    store.dispatch({ type: "add", id: "a" }); // re-mount
    expect(store.getSnapshot()).toEqual([{ id: "a", state: "open" }]);
    store.dispatch({ type: "remove", id: "a" }); // desmontaje real
    expect(store.getSnapshot()).toHaveLength(0);
  });

  it("con dos paneles, depth/level se recomponen tras el doble montaje", () => {
    const store = createStackStore();
    for (const id of ["a", "b"]) {
      store.dispatch({ type: "add", id });
      store.dispatch({ type: "remove", id });
      store.dispatch({ type: "add", id });
    }
    expect(levelOf(store.getSnapshot(), "a")).toBe(0);
    expect(depthOf(store.getSnapshot(), "a")).toBe(1);
    expect(depthOf(store.getSnapshot(), "b")).toBe(0);
  });
});
