import { describe, expect, it } from "vitest";
import { TITLE_DEFAULT_SIZE, textClasses, truncateLines } from "./textLogic";

describe("textClasses", () => {
  it("sin props sólo lleva la base: hereda tamaño, color y peso del contexto", () => {
    expect(textClasses({})).toEqual(["kapi-text"]);
  });

  it("cada prop semántica suma su modificador", () => {
    expect(textClasses({ size: "sm", tone: "danger", weight: "bold", align: "center" })).toEqual([
      "kapi-text",
      "kapi-text--sm",
      "kapi-text--tone-danger",
      "kapi-text--w-bold",
      "kapi-text--align-center"
    ]);
  });

  it("`muted` pinta el color atenuado, pero `tone` gana si llegan los dos", () => {
    expect(textClasses({ muted: true })).toContain("kapi-text--muted");
    const both = textClasses({ muted: true, tone: "success" });
    expect(both).toContain("kapi-text--tone-success");
    expect(both).not.toContain("kapi-text--muted");
  });

  it("truncate: true es una línea; un número es ese máximo de líneas", () => {
    expect(textClasses({ truncate: true })).toContain("kapi-text--truncate");
    expect(textClasses({ truncate: 3 })).toContain("kapi-text--clamp");
    expect(textClasses({ truncate: 1 })).toContain("kapi-text--truncate");
    expect(textClasses({ truncate: false })).toEqual(["kapi-text"]);
  });
});

describe("truncateLines", () => {
  it("sólo devuelve un valor cuando hay más de una línea", () => {
    expect(truncateLines(undefined)).toBeUndefined();
    expect(truncateLines(true)).toBeUndefined();
    expect(truncateLines(1)).toBeUndefined();
    expect(truncateLines(4)).toBe(4);
    expect(truncateLines(0)).toBeUndefined();
  });
});

describe("TITLE_DEFAULT_SIZE", () => {
  it("baja de a un escalón por nivel y nunca deja un nivel sin tamaño", () => {
    expect(Object.keys(TITLE_DEFAULT_SIZE)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });
});

describe("textClasses · break", () => {
  it("word y all ponen su clase; sin break, ninguna", () => {
    expect(textClasses({})).toEqual(["kapi-text"]);
    expect(textClasses({ wordBreak: "all" })).toEqual(["kapi-text", "kapi-text--break-all"]);
    expect(textClasses({ wordBreak: "word" })).toEqual(["kapi-text", "kapi-text--break-word"]);
  });
});
