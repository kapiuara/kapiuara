import { describe, expect, it } from "vitest";
import {
  matrixShape,
  nextTextCount,
  pairById,
  presentKinds,
  resultSides,
  sidesOfKind,
  stackedLength
} from "./questionResultLogic";
import * as fx from "./results.fixtures";
import type { KapiMatrixResultRow, KapiResultQuestion } from "./types";

const LABELS = { total: "Total", cut: "Norte" };
const matrixOf = (question: KapiResultQuestion) =>
  matrixShape(sidesOfKind(resultSides(question, LABELS), "matrix"));
const row = (percentages: number[]): KapiMatrixResultRow => ({
  id: "r",
  label: "R",
  answers: 9,
  options: percentages.map((p, i) => fx.option(`c${i}`, `C${i}`, 1, p))
});

describe("sides", () => {
  it("only the total without a cut, and an absent side is never a kind to draw", () => {
    expect(resultSides(fx.multiple, LABELS).map((side) => side.side)).toEqual(["total"]);
    const absentCut = { ...fx.yesNo, cut: fx.absent("minimum", "Pocas") };
    expect(presentKinds(resultSides(absentCut, LABELS))).toEqual(["options"]);
    expect(presentKinds(resultSides({ ...fx.yesNo, total: absentCut.cut, cut: null }, LABELS))).toEqual([]);
  });

  it("two sides that disagree on the type are both drawn", () => {
    expect(presentKinds(resultSides({ ...fx.yesNo, cut: fx.dated.total }, LABELS))).toEqual([
      "options",
      "date"
    ]);
  });
});

it("pairById keeps the order of the first side and adds at the end what only the other has", () => {
  const a = { id: "a", label: "A" };
  const b = { id: "b", label: "B" };
  const c = { id: "c", label: "C" };
  expect(
    pairById([
      [a, b],
      [c, b]
    ])
  ).toEqual([
    { id: "a", label: "A", values: [a, undefined] },
    { id: "b", label: "B", values: [b, b] },
    { id: "c", label: "C", values: [undefined, c] }
  ]);
});

describe("matrixShape", () => {
  it("keeps the two sides of a row together", () => {
    const { lines, stackable } = matrixOf(fx.matrix);
    expect(lines.map((line) => line.id)).toEqual(["total:luz", "cut:luz", "total:ruido", "cut:ruido"]);
    expect(stackable).toBe(true);
  });

  it("does not stack more columns than colors, nor rows that add up to more than 100", () => {
    expect(matrixOf(fx.wideMatrix).stackable).toBe(false);
    const multiple: KapiResultQuestion = {
      ...fx.matrix,
      total: { kind: "matrix", rows: [row([80, 60])] },
      cut: null
    };
    expect(matrixOf(multiple).stackable).toBe(false);
  });
});

it("stackedLength never lets a rounded row pass 100, and leaves a shorter one as it came", () => {
  const rounded = row([33.4, 33.4, 33.4]);
  const sum = rounded.options.reduce((total, option) => total + stackedLength(option, rounded), 0);
  expect(sum).toBeLessThan(100);
  expect(sum).toBeGreaterThan(99.9);
  const short = row([20, 30]);
  expect(short.options.map((option) => stackedLength(option, short))).toEqual([20, 30]);
});

it("nextTextCount adds a step, stops at what arrived and goes back to the short list", () => {
  expect(nextTextCount(5, 500, 5)).toBe(55);
  expect(nextTextCount(5, 12, 5)).toBe(12);
  expect(nextTextCount(12, 12, 5)).toBe(5);
});
