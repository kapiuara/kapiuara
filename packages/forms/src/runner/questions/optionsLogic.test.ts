import { describe, expect, it } from "vitest";
import { limitCodePoints, orderOptions } from "./optionsLogic";

const options = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, label: id }));
const ids = (list: { id: string }[]) => list.map((option) => option.id);

describe("orderOptions", () => {
  it("sin pedirlo o sin semilla, deja el orden de la pregunta", () => {
    expect(ids(orderOptions(options, false, "s", "q"))).toEqual(ids(options));
    expect(ids(orderOptions(options, undefined, "s", "q"))).toEqual(ids(options));
    expect(ids(orderOptions(options, true, undefined, "q"))).toEqual(ids(options));
  });

  it("mezcla igual para la misma persona y pregunta, y distinto para otra pregunta", () => {
    const one = ids(orderOptions(options, true, "s", "q1"));
    expect(one).not.toEqual(ids(options));
    expect(ids(orderOptions(options, true, "s", "q1"))).toEqual(one);
    expect(ids(orderOptions(options, true, "s", "q2"))).not.toEqual(one);
    expect([...one].sort()).toEqual(ids(options));
  });

  it("una opción fija conserva su lugar", () => {
    const fixed = options.map((option, index) => (index === 5 ? { ...option, fixed: true } : option));
    expect(ids(orderOptions(fixed, true, "s", "q1"))[5]).toBe("f");
  });
});

describe("limitCodePoints", () => {
  it("leaves a text within the limit as it is", () => {
    expect(limitCodePoints("hola", 4)).toBe("hola");
    expect(limitCodePoints("", 3)).toBe("");
  });

  it("counts code points, not UTF-16 units: an emoji counts one", () => {
    expect(limitCodePoints("😀😀😀", 3)).toBe("😀😀😀");
    expect(limitCodePoints("😀😀😀", 2)).toBe("😀😀");
    expect(limitCodePoints("a😀b", 2)).toBe("a😀");
  });

  it("cuts a longer text at the limit", () => {
    expect(limitCodePoints("abcdef", 3)).toBe("abc");
  });
});
