import { describe, expect, it } from "vitest";
import type { KapiFormQuestion, KapiFormSection } from "../model";
import { drawnQuestionFields, drawnSectionFields, offersFrom } from "./propertiesLogic";
import type { KapiBuilderProperty } from "./propertiesLogic";

const drawn = (question: object, hidden: KapiBuilderProperty[] = []) => [
  ...drawnQuestionFields({ id: "q", title: "Q", ...question } as KapiFormQuestion, offersFrom(hidden))
];

describe("what the builder offers", () => {
  it("never hides the options or the rows: without them there is no question", () => {
    const hidden = ["single_choice.options", "matrix.rows"] as unknown as KapiBuilderProperty[];
    expect(drawn({ type: "single_choice", options: [] }, hidden)).toContain("options");
    expect(drawn({ type: "matrix", rows: [], options: [] }, hidden)).toContain("rows");
  });

  it("offers the text of «other» only when it is on", () => {
    expect(drawn({ type: "single_choice", options: [] })).not.toContain("otherLabel");
    expect(drawn({ type: "single_choice", options: [], other: true })).toContain("otherLabel");
  });

  it("a matrix has a scale or columns, and a null scale is no scale", () => {
    expect(drawn({ type: "matrix", scale: { from: 1, to: 5 } })).not.toContain("options");
    expect(drawn({ type: "matrix", scale: null })).toEqual(expect.arrayContaining(["options", "multiple"]));
  });

  it("the ends of a scale with a fixed range have no field", () => {
    expect(drawn({ type: "scale", preset: "nps", from: 0, to: 10 })).not.toContain("to");
    expect(drawn({ type: "scale", from: 0, to: 10 })).toContain("to");
  });

  it("a text has no required switch if it is only informative", () => {
    expect(drawn({ type: "info" })).not.toContain("required");
    expect(drawn({ type: "short_text" }, ["question.help"])).toEqual([
      "title",
      "type",
      "visibleIf",
      "required"
    ]);
  });

  it("repeating is offered with lists, or if the section already repeats", () => {
    const section = { id: "s", title: "S", questions: [] } as KapiFormSection;
    const offers = offersFrom(undefined);
    expect(drawnSectionFields(section, offers, false)).not.toContain("repeatFor");
    expect(drawnSectionFields(section, offers, true)).toContain("repeatFor");
    expect(drawnSectionFields({ ...section, repeatFor: { list: "x" } }, offers, false)).toContain(
      "repeatFor"
    );
  });
});
