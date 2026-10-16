import { describe, expect, it } from "vitest";
import { textareaClasses } from "./CapyTextarea";
import { sliderClasses } from "./CapySlider";
import { stepperClasses } from "./CapyNumberStepper";
import { ratingClasses } from "./CapyRating";

describe("class builders", () => {
  it("textarea", () => {
    expect(textareaClasses()).toBe("capy-input capy-textarea");
    expect(textareaClasses({ status: "err", autosize: true, className: "x" })).toBe(
      "capy-input capy-input--err capy-textarea capy-textarea--auto x"
    );
  });
  it("slider", () => {
    expect(sliderClasses()).toBe("capy-slider");
    expect(sliderClasses({ tone: "danger", disabled: true })).toBe(
      "capy-slider capy-slider--danger capy-slider--disabled"
    );
  });
  it("stepper", () => {
    expect(stepperClasses()).toBe("capy-stepper");
    expect(stepperClasses({ size: "lg", className: "w" })).toBe("capy-stepper capy-stepper--lg w");
  });
  it("rating", () => {
    expect(ratingClasses()).toBe("capy-rating");
    expect(ratingClasses({ size: "sm", interactive: true, disabled: true })).toBe(
      "capy-rating capy-rating--sm capy-rating--interactive capy-rating--disabled"
    );
  });
});
