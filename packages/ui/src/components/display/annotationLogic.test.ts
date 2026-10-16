import { describe, expect, it } from "vitest";
import { annotationClasses, annotationRole } from "./annotationLogic";

describe("annotationClasses", () => {
  it("default: primary + dotted, no clickable", () => {
    expect(annotationClasses()).toBe("capy-annotation capy-annotation--primary capy-annotation--dotted");
  });

  it("compone tono, subrayado, clickable y className", () => {
    expect(annotationClasses({ underline: "solid", tone: "warning", clickable: true, className: "x" })).toBe(
      "capy-annotation capy-annotation--warning capy-annotation--solid capy-annotation--clickable x"
    );
  });

  it("underline none", () => {
    expect(annotationClasses({ underline: "none", tone: "neutral" })).toContain("capy-annotation--none");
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
