import { describe, expect, it } from "vitest";
import {
  chooseMatrixAnswer,
  matrixFieldName,
  matrixRowAnswers,
  toggleMatrixAnswer,
  unansweredRows
} from "./matrixLogic";

const ROWS = [{ id: "price" }, { id: "quality" }, { id: "support", disabled: true }] as const;

describe("matrixRowAnswers", () => {
  it("reads a row as a list in both modes", () => {
    expect(matrixRowAnswers({ price: "good" }, "price")).toEqual(["good"]);
    expect(matrixRowAnswers({ price: ["good", "bad"] }, "price")).toEqual(["good", "bad"]);
    expect(matrixRowAnswers<string, string>({}, "price")).toEqual([]);
  });
});

describe("chooseMatrixAnswer", () => {
  it("sets the row and keeps the others", () => {
    const value = { price: "good" };
    expect(chooseMatrixAnswer<string, string>(value, "quality", "bad")).toEqual({
      price: "good",
      quality: "bad"
    });
    expect(value).toEqual({ price: "good" });
  });

  it("replaces the answer of the row", () => {
    expect(chooseMatrixAnswer<string, string>({ price: "good" }, "price", "bad")).toEqual({ price: "bad" });
  });

  it("returns the same record when nothing changes", () => {
    const value = { price: "good" };
    expect(chooseMatrixAnswer(value, "price", "good")).toBe(value);
  });
});

describe("toggleMatrixAnswer", () => {
  it("adds a column to the row, in the order chosen", () => {
    const value: Partial<Record<string, string[]>> = { price: ["bad"] };
    expect(toggleMatrixAnswer(value, "price", "good")).toEqual({ price: ["bad", "good"] });
    expect(toggleMatrixAnswer(value, "quality", "good")).toEqual({ price: ["bad"], quality: ["good"] });
    expect(value).toEqual({ price: ["bad"] });
  });

  it("removes a chosen column", () => {
    expect(toggleMatrixAnswer({ price: ["bad", "good"] }, "price", "bad")).toEqual({ price: ["good"] });
  });

  it("drops the row when its last answer goes away", () => {
    const next = toggleMatrixAnswer({ price: ["bad"], quality: ["good"] }, "price", "bad");
    expect(next).toEqual({ quality: ["good"] });
    expect("price" in next).toBe(false);
  });
});

describe("unansweredRows", () => {
  it("lists the rows missing from the value, in row order", () => {
    expect(unansweredRows(ROWS, {})).toEqual(["price", "quality"]);
    expect(unansweredRows(ROWS, { quality: "good" })).toEqual(["price"]);
    expect(unansweredRows(ROWS, { price: "bad", quality: "good" })).toEqual([]);
  });

  it("counts an empty list as unanswered", () => {
    expect(unansweredRows(ROWS, { price: [], quality: ["good"] })).toEqual(["price"]);
  });

  it("skips disabled rows: they cannot be answered", () => {
    expect(unansweredRows(ROWS, {})).not.toContain("support");
  });
});

describe("matrixFieldName", () => {
  it("names a row as <name>[<rowId>]", () => {
    expect(matrixFieldName("survey", "price")).toBe("survey[price]");
  });
});
