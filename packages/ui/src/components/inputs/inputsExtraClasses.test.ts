import { describe, expect, it } from "vitest";
import { textareaClasses } from "./KapiTextarea";
import { sliderClasses } from "./KapiSlider";
import { stepperClasses } from "./KapiNumberStepper";
import { ratingClasses } from "./KapiRating";

describe("class builders", () => {
  it("textarea", () => {
    expect(textareaClasses()).toBe("kapi-input kapi-input--md kapi-textarea");
    expect(textareaClasses({ status: "err", autosize: true, className: "x" })).toBe(
      "kapi-input kapi-input--md kapi-input--err kapi-textarea kapi-textarea--auto x"
    );
  });
  it("slider", () => {
    expect(sliderClasses()).toBe("kapi-slider");
    expect(sliderClasses({ tone: "danger", disabled: true })).toBe(
      "kapi-slider kapi-slider--danger kapi-slider--disabled"
    );
  });
  it("stepper", () => {
    expect(stepperClasses()).toBe("kapi-stepper kapi-stepper--md");
    expect(stepperClasses({ size: "lg", className: "w" })).toBe("kapi-stepper kapi-stepper--lg w");
  });
  it("rating", () => {
    expect(ratingClasses()).toBe("kapi-rating kapi-rating--md");
    expect(ratingClasses({ size: "sm", interactive: true, disabled: true })).toBe(
      "kapi-rating kapi-rating--sm kapi-rating--interactive kapi-rating--disabled"
    );
  });
});
