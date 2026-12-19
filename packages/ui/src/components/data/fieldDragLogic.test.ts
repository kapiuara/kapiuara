import { expect, it } from "vitest";
import { dropIndex } from "./fieldDragLogic";

const box = (left: number, top: number) => ({ left, right: left + 100, top, bottom: top + 30 });
const chips = [box(0, 0), box(110, 0), box(0, 40)];

it.each([
  ["antes del primero", { x: 10, y: 15 }, 0],
  ["pasada la mitad del primero", { x: 80, y: 15 }, 1],
  ["al final del primer renglón", { x: 300, y: 15 }, 2],
  ["al final del segundo renglón", { x: 300, y: 55 }, 3],
  ["debajo de todo", { x: 5, y: 200 }, 3],
  ["entre los dos renglones", { x: 300, y: 35 }, 2]
])("%s", (_, point, index) => {
  expect(dropIndex(chips, point)).toBe(index);
});

it("de derecha a izquierda, la mitad izquierda es después", () => {
  expect(dropIndex([box(110, 0), box(0, 0)], { x: 120, y: 15 }, true)).toBe(1);
  expect(dropIndex([box(110, 0), box(0, 0)], { x: 200, y: 15 }, true)).toBe(0);
});

it("sin chips, el primer lugar", () => {
  expect(dropIndex([], { x: 0, y: 0 })).toBe(0);
});
