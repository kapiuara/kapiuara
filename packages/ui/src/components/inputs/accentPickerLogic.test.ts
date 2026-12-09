import { describe, expect, it } from "vitest";
import { KAPI_ACCENTS } from "../../hooks/accentLogic";
import { ACCENT_PICKER_PRESETS, accentPickerSelection, customColorValue } from "./accentPickerLogic";

describe("accentPickerSelection", () => {
  it("an empty choice is the system's default", () => {
    expect(accentPickerSelection("")).toEqual({ kind: "default" });
  });

  it("a preset name is that preset", () => {
    expect(accentPickerSelection("teal")).toEqual({ kind: "preset", name: "teal" });
  });

  it("any other readable colour is a colour of the person's own, as hex", () => {
    expect(accentPickerSelection("#2E7D32")).toEqual({ kind: "custom", hex: "#2e7d32" });
    expect(accentPickerSelection("rgb(46, 125, 50)")).toEqual({ kind: "custom", hex: "#2e7d32" });
  });

  it("a value kapiuara cannot read counts as the default, the colour the page shows", () => {
    expect(accentPickerSelection("hsl(120 50% 50%)")).toEqual({ kind: "default" });
  });
});

describe("customColorValue", () => {
  it("is the person's own colour when there is one", () => {
    expect(customColorValue("#2e7d32")).toBe("#2e7d32");
  });

  it("starts from the chosen preset, or the first one, since a colour input needs a value", () => {
    expect(customColorValue("teal")).toBe(KAPI_ACCENTS.teal);
    expect(customColorValue("")).toBe(KAPI_ACCENTS.red);
  });
});

it("offers every preset, in the library's order", () => {
  expect(ACCENT_PICKER_PRESETS).toEqual(Object.keys(KAPI_ACCENTS));
});
