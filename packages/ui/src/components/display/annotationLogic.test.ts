import { describe, expect, it } from "vitest";
import { annotationClasses, annotationRole } from "./annotationLogic";

describe("annotationClasses", () => {
  it("default: primary + dotted, no clickable", () => {
    expect(annotationClasses()).toBe(
      "kapiuara-annotation kapiuara-annotation--primary kapiuara-annotation--dotted"
    );
  });

  it("compone tono, subrayado, clickable y className", () => {
    expect(annotationClasses({ underline: "solid", tone: "warning", clickable: true, className: "x" })).toBe(
      "kapiuara-annotation kapiuara-annotation--warning kapiuara-annotation--solid kapiuara-annotation--clickable x"
    );
  });

  it("underline none", () => {
    expect(annotationClasses({ underline: "none", tone: "neutral" })).toContain("kapiuara-annotation--none");
  });
});

describe("annotationRole", () => {
  it("sin onClick ni popover: span focuseable, tooltip", () => {
    expect(annotationRole(undefined, undefined, "texto")).toEqual({
      element: "span",
      tabIndex: 0,
      mode: "tooltip"
    });
  });

  it("con onClick: button, sin tabIndex explícito", () => {
    expect(annotationRole(() => {}, undefined, "texto")).toEqual({
      element: "button",
      tabIndex: undefined,
      mode: "tooltip"
    });
  });

  it("con popover: modo popover", () => {
    expect(annotationRole(undefined, { body: "b" }, "i").mode).toBe("popover");
    expect(annotationRole(() => {}, { title: "t", body: "b" }, "i")).toMatchObject({
      element: "button",
      mode: "popover"
    });
  });

  it("info no textual cae a popover", () => {
    expect(annotationRole(undefined, undefined, { type: "b" } as never).mode).toBe("popover");
  });
});
