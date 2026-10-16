import { describe, expect, it } from "vitest";
import { isThenable, runSubmit } from "./canvasFormLogic";

const recorder = () => {
  const calls: string[] = [];
  return {
    calls,
    hooks: { onStart: () => calls.push("start"), onEnd: () => calls.push("end") }
  };
};

describe("isThenable", () => {
  it("detects promises and thenables only", () => {
    expect(isThenable(Promise.resolve())).toBe(true);
    expect(isThenable({ then: () => undefined })).toBe(true);
    expect(isThenable(undefined)).toBe(false);
    expect(isThenable(null)).toBe(false);
    expect(isThenable(42)).toBe(false);
    expect(isThenable({})).toBe(false);
  });
});

describe("runSubmit", () => {
  it("does not toggle the busy state for a sync handler", async () => {
    const { calls, hooks } = recorder();
    await runSubmit(() => calls.push("handler"), hooks);
    expect(calls).toEqual(["handler"]);
  });

  it("brackets an async handler with start and end", async () => {
    const { calls, hooks } = recorder();
    await runSubmit(async () => {
      calls.push("handler");
    }, hooks);
    expect(calls).toEqual(["handler", "start", "end"]);
  });

  it("ends the busy state and re-throws when no onError is given", async () => {
    const { calls, hooks } = recorder();
    await expect(runSubmit(() => Promise.reject(new Error("boom")), hooks)).rejects.toThrow("boom");
    expect(calls).toEqual(["start", "end"]);
  });

  it("routes a rejection to onError instead of throwing", async () => {
    const { calls, hooks } = recorder();
    const errors: unknown[] = [];
    await runSubmit(() => Promise.reject(new Error("boom")), { ...hooks, onError: (e) => errors.push(e) });
    expect(calls).toEqual(["start", "end"]);
    expect(errors).toHaveLength(1);
  });

  it("treats a synchronous throw like a rejection without a busy cycle", async () => {
    const { calls, hooks } = recorder();
    await expect(
      runSubmit(() => {
        throw new Error("sync");
      }, hooks)
    ).rejects.toThrow("sync");
    expect(calls).toEqual([]);
  });
});
