import { describe, expect, it } from "vitest";
import { cardAtEdge, loadsAlone, shownMessage } from "./cardListLogic";

describe("cardAtEdge", () => {
  const cards = [
    { id: "a", top: -150, bottom: -50 },
    { id: "b", top: -30, bottom: 70 },
    { id: "c", top: 90, bottom: 190 }
  ];
  it("is the first card still in view, with its distance to the edge", () => {
    expect(cardAtEdge(cards, 0)).toEqual({ id: "b", offset: -30 });
  });
  it("is nothing at the start of the list, past its end or without cards", () => {
    expect(cardAtEdge(cards, -200)).toBeNull();
    expect(cardAtEdge(cards, 500)).toBeNull();
    expect(cardAtEdge([], 0)).toBeNull();
  });
});

describe("loadsAlone", () => {
  const on = { autoLoad: true, limit: 3, done: 0, busy: false, failed: false };
  it("asks until the limit, never while busy or after an error", () => {
    expect(loadsAlone(on)).toBe(true);
    expect(loadsAlone({ ...on, done: 2 })).toBe(true);
    expect(loadsAlone({ ...on, done: 3 })).toBe(false);
    expect(loadsAlone({ ...on, busy: true })).toBe(false);
    expect(loadsAlone({ ...on, failed: true })).toBe(false);
    expect(loadsAlone({ ...on, autoLoad: false })).toBe(false);
  });
});

it("shownMessage: no total, no count; a stale total never reads lower than what is shown", () => {
  expect(shownMessage(5, undefined, "{n} de {total}", String)).toBeNull();
  expect(shownMessage(5, 20, "{n} de {total}", String)).toBe("5 de 20");
  expect(shownMessage(22, 20, "{n} de {total}", String)).toBe("22 de 22");
});
