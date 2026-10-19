import { describe, expect, it } from "vitest";
import { rafThrottle, type FrameScheduler } from "./rafThrottle";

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
