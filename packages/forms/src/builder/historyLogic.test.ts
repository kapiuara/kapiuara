import { describe, expect, it } from "vitest";
import type { KapiQuestionnaire } from "../model";
import { EMPTY, RICH } from "./builder.fixtures";
import { builderHistoryReducer, createBuilderHistory } from "./historyLogic";
import type { KapiBuilderHistory, KapiBuilderHistoryAction } from "./historyLogic";

const titled = (title: string): KapiQuestionnaire => ({ ...EMPTY, title });
const run = (state: KapiBuilderHistory, ...actions: KapiBuilderHistoryAction[]) =>
  actions.reduce(builderHistoryReducer, state);
const edit = (title: string, group?: string): KapiBuilderHistoryAction => ({
  type: "edit",
  questionnaire: titled(title),
  group
});
const undo = { type: "undo" } as const;
const redo = { type: "redo" } as const;

describe("builderHistoryReducer", () => {
  it("undoes and redoes, and stops at both ends", () => {
    const state = run(createBuilderHistory(EMPTY), edit("a"), edit("b"));
    expect(run(state, undo).present.title).toBe("a");
    expect(run(state, undo, undo).present).toBe(EMPTY);
    expect(run(state, undo, undo, undo).present).toBe(EMPTY);
    expect(run(state, undo, undo, redo, redo, redo)).toEqual(state);
  });

  it("joins consecutive edits of the same field in one step", () => {
    const state = run(createBuilderHistory(EMPTY), edit("h", "t"), edit("ho", "t"), edit("hol", "t"));
    expect(state.past).toHaveLength(1);
    expect(run(state, undo).present).toBe(EMPTY);
    expect(run(state, undo, redo).present.title).toBe("hol");
  });

  it("starts a new step with another field, without a group, after closing it and after undoing", () => {
    const start = createBuilderHistory(EMPTY);
    expect(run(start, edit("a", "t"), edit("b", "u"), edit("c", "t")).past).toHaveLength(3);
    expect(run(start, edit("a"), edit("b")).past).toHaveLength(2);
    expect(run(start, edit("a", "t"), { type: "close_group" }, edit("b", "t")).past).toHaveLength(2);
    expect(run(start, edit("a", "t"), edit("b", "u"), undo, edit("c", "t")).past).toHaveLength(2);
  });

  it("forgets what was undone when there is a new edit, but not when nothing changed", () => {
    const state = run(createBuilderHistory(EMPTY), edit("a"), undo);
    expect(run(state, edit("b")).future).toEqual([]);
    expect(run(state, { type: "edit", questionnaire: state.present })).toBe(state);
  });

  it("keeps at most the given number of steps, dropping the oldest", () => {
    let state = createBuilderHistory(EMPTY, { limit: 3 });
    for (const title of ["a", "b", "c", "d", "e"]) state = run(state, edit(title));
    expect(state.past).toHaveLength(3);
    expect(run(state, undo, undo, undo, undo).present.title).toBe("b");
    expect(run(createBuilderHistory(EMPTY, { limit: 0 }), edit("a"), undo).present.title).toBe("a");
  });

  it("starts over when the app brings another questionnaire", () => {
    const state = run(createBuilderHistory(EMPTY), edit("a"), edit("b"), undo, {
      type: "replace",
      questionnaire: RICH
    });
    expect(state).toMatchObject({ past: [], present: RICH, future: [], focus: null });
    expect(run(state, undo).present).toBe(RICH);
  });

  it("keeps the steps when the app brings back the same content", () => {
    const state = run(createBuilderHistory(EMPTY), edit("a", "t"));
    expect(run(state, { type: "replace", questionnaire: state.present })).toBe(state);
    const { title, ...rest } = state.present;
    const same = { ...rest, title, description: undefined };
    const next = run(state, { type: "replace", questionnaire: same });
    expect(next.present).toBe(same);
    expect(next.past).toBe(state.past);
    expect(run(next, edit("ab", "t")).past).toHaveLength(1);
  });

  it("says where each step was, unless that place is gone", () => {
    const focus = { kind: "question", questionId: "uso" } as const;
    const without: KapiQuestionnaire = { ...RICH, sections: [] };
    const state = run(createBuilderHistory(RICH), { type: "edit", questionnaire: titled("x"), focus });
    expect(run(state, undo).focus).toEqual(focus);
    const added = run(createBuilderHistory(without), { type: "edit", questionnaire: RICH, focus });
    expect(run(added, undo).focus).toBeNull();
    expect(run(added, undo, redo).focus).toEqual(focus);
  });
});
