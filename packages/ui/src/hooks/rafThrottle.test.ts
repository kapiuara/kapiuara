import { describe, expect, it } from "vitest";
import { onViewportChange, rafThrottle, type FrameScheduler } from "./rafThrottle";

/** rAF falso: guarda los callbacks y los corre a mano con `tick()`. */
const fakeFrames = () => {
  let next = 1;
  const queue = new Map<number, () => void>();
  const scheduler: FrameScheduler = {
    request: (cb) => {
      const id = next++;
      queue.set(id, cb);
      return id;
    },
    cancel: (id) => {
      queue.delete(id);
    }
  };
  const tick = () => {
    const cbs = [...queue.values()];
    queue.clear();
    cbs.forEach((cb) => cb());
  };
  return { scheduler, tick, pending: () => queue.size };
};

describe("rafThrottle", () => {
  it("coalesces several calls into one per frame, with the last arguments", () => {
    const frames = fakeFrames();
    const calls: number[] = [];
    const run = rafThrottle((n: number) => calls.push(n), frames.scheduler);
    run(1);
    run(2);
    run(3);
    expect(calls).toEqual([]);
    expect(frames.pending()).toBe(1);
    frames.tick();
    expect(calls).toEqual([3]);
  });

  it("schedules a new frame after the previous one ran", () => {
    const frames = fakeFrames();
    const calls: number[] = [];
    const run = rafThrottle((n: number) => calls.push(n), frames.scheduler);
    run(1);
    frames.tick();
    run(2);
    frames.tick();
    expect(calls).toEqual([1, 2]);
  });

  it("cancel drops the pending frame", () => {
    const frames = fakeFrames();
    const calls: number[] = [];
    const run = rafThrottle((n: number) => calls.push(n), frames.scheduler);
    run(1);
    run.cancel();
    expect(frames.pending()).toBe(0);
    frames.tick();
    expect(calls).toEqual([]);
  });

  it("flush runs the pending call right away and only once", () => {
    const frames = fakeFrames();
    const calls: number[] = [];
    const run = rafThrottle((n: number) => calls.push(n), frames.scheduler);
    run(7);
    run.flush();
    frames.tick();
    expect(calls).toEqual([7]);
    run.flush();
    expect(calls).toEqual([7]);
  });

  it("falls back to a timer when there is no requestAnimationFrame (SSR/tests)", async () => {
    const calls: number[] = [];
    const run = rafThrottle((n: number) => calls.push(n));
    run(1);
    run(2);
    await new Promise((r) => setTimeout(r, 40));
    expect(calls).toEqual([2]);
  });
});

describe("onViewportChange", () => {
  /** Target falso: registra listeners y permite disparar eventos a mano. */
  const fakeTarget = () => {
    const listeners: Array<{ type: string; fn: () => void; options: AddEventListenerOptions }> = [];
    return {
      listeners,
      addEventListener: (type: string, fn: () => void, options: AddEventListenerOptions) =>
        listeners.push({ type, fn, options }),
      removeEventListener: (type: string, fn: () => void) => {
        const i = listeners.findIndex((l) => l.type === type && l.fn === fn);
        if (i >= 0) listeners.splice(i, 1);
      },
      fire: (type: string) => listeners.filter((l) => l.type === type).forEach((l) => l.fn())
    };
  };

  it("listens to capture-phase scroll and resize as passive listeners", () => {
    const target = fakeTarget();
    onViewportChange(() => {}, { target, scheduler: fakeFrames().scheduler });
    expect(target.listeners.map((l) => [l.type, l.options])).toEqual([
      ["scroll", { capture: true, passive: true }],
      ["resize", { passive: true }]
    ]);
  });

  it("runs the callback once per frame no matter how many events fired", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    let runs = 0;
    onViewportChange(() => runs++, { target, scheduler: frames.scheduler });
    target.fire("scroll");
    target.fire("scroll");
    target.fire("resize");
    expect(runs).toBe(0);
    frames.tick();
    expect(runs).toBe(1);
  });

  it("cleanup removes the listeners and cancels the pending frame", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    let runs = 0;
    const stop = onViewportChange(() => runs++, { target, scheduler: frames.scheduler });
    target.fire("scroll");
    stop();
    frames.tick();
    expect(runs).toBe(0);
    expect(target.listeners).toEqual([]);
  });

  it("comparte un solo juego de listeners y un solo frame entre todos los suscriptores del mismo target", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    const runs: string[] = [];
    const options = { target, scheduler: frames.scheduler };
    onViewportChange(() => runs.push("a"), options);
    onViewportChange(() => runs.push("b"), options);
    onViewportChange(() => runs.push("c"), options);
    expect(target.listeners.map((l) => l.type)).toEqual(["scroll", "resize"]);
    target.fire("scroll");
    target.fire("resize");
    expect(frames.pending()).toBe(1);
    frames.tick();
    expect(runs).toEqual(["a", "b", "c"]);
  });

  it("al salir un suscriptor los demás siguen; el último saca los listeners", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    const runs: string[] = [];
    const options = { target, scheduler: frames.scheduler };
    const stopA = onViewportChange(() => runs.push("a"), options);
    const stopB = onViewportChange(() => runs.push("b"), options);
    target.fire("scroll");
    // `a` sale con un frame pendiente: no se lo llama, pero el frame sigue para `b`.
    stopA();
    stopA();
    expect(target.listeners).toHaveLength(2);
    frames.tick();
    expect(runs).toEqual(["b"]);
    stopB();
    expect(target.listeners).toEqual([]);
    expect(frames.pending()).toBe(0);
    // Un suscriptor nuevo vuelve a enganchar.
    onViewportChange(() => runs.push("c"), options);
    expect(target.listeners.map((l) => l.type)).toEqual(["scroll", "resize"]);
  });

  it("el mismo callback suscripto dos veces cuenta como dos suscripciones", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    let runs = 0;
    const fn = () => runs++;
    const options = { target, scheduler: frames.scheduler };
    const stop = onViewportChange(fn, options);
    onViewportChange(fn, options);
    stop();
    target.fire("resize");
    frames.tick();
    expect(runs).toBe(1);
  });

  it('`events: "resize"` no escucha scroll: sólo se lo llama si en el frame hubo un resize', () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    const runs: string[] = [];
    const stop = onViewportChange(() => runs.push("resize-only"), {
      target,
      scheduler: frames.scheduler,
      events: "resize"
    });
    // Sin suscriptores de scroll no hay listener de scroll.
    expect(target.listeners.map((l) => [l.type, l.options])).toEqual([["resize", { passive: true }]]);
    const stopAll = onViewportChange(() => runs.push("all"), { target, scheduler: frames.scheduler });
    expect(target.listeners.map((l) => l.type).sort()).toEqual(["resize", "scroll"]);
    target.fire("scroll");
    frames.tick();
    expect(runs).toEqual(["all"]);
    target.fire("scroll");
    target.fire("resize");
    frames.tick();
    expect(runs).toEqual(["all", "resize-only", "all"]);
    // Se va el único que escuchaba scroll: el listener de scroll sale, el de resize queda.
    stopAll();
    expect(target.listeners.map((l) => l.type)).toEqual(["resize"]);
    stop();
    expect(target.listeners).toEqual([]);
  });

  it("un suscriptor que falla no deja sin correr a los demás (el error se propaga igual)", () => {
    const target = fakeTarget();
    const frames = fakeFrames();
    const runs: string[] = [];
    const options = { target, scheduler: frames.scheduler };
    onViewportChange(() => {
      throw new Error("boom");
    }, options);
    onViewportChange(() => runs.push("b"), options);
    target.fire("scroll");
    expect(() => frames.tick()).toThrow("boom");
    expect(runs).toEqual(["b"]);
  });

  it("targets distintos no comparten listeners", () => {
    const one = fakeTarget();
    const two = fakeTarget();
    const frames = fakeFrames();
    let runs = 0;
    onViewportChange(() => runs++, { target: one, scheduler: frames.scheduler });
    onViewportChange(() => runs++, { target: two, scheduler: frames.scheduler });
    expect(one.listeners).toHaveLength(2);
    expect(two.listeners).toHaveLength(2);
    one.fire("scroll");
    frames.tick();
    expect(runs).toBe(1);
  });
});
