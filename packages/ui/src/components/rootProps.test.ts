import { describe, expect, it } from "vitest";
import { joinClasses } from "./rootProps";

describe("joinClasses", () => {
  it("une las clases presentes en orden y descarta las vacías", () => {
    expect(joinClasses("a", false, undefined, "", null, "b")).toBe("a b");
    expect(joinClasses()).toBe("");
  });
});
