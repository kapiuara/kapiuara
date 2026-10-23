import { describe, expect, it } from "vitest";
import { textareaClasses } from "./KapiuaraTextarea";
import { sliderClasses } from "./KapiuaraSlider";
import { stepperClasses } from "./KapiuaraNumberStepper";
import { ratingClasses } from "./KapiuaraRating";

describe("class builders", () => {
  it("textarea", () => {
    expect(textareaClasses()).toBe("kapiuara-input kapiuara-textarea");
    expect(textareaClasses({ status: "err", autosize: true, className: "x" })).toBe(
      "kapiuara-input kapiuara-input--err kapiuara-textarea kapiuara-textarea--auto x"
    );
  });
  it("slider", () => {
    expect(sliderClasses()).toBe("kapiuara-slider");
    expect(sliderClasses({ tone: "danger", disabled: true })).toBe(
      "kapiuara-slider kapiuara-slider--danger kapiuara-slider--disabled"
    );
  });
  it("stepper", () => {
    expect(stepperClasses()).toBe("kapiuara-stepper");
    expect(stepperClasses({ size: "lg", className: "w" })).toBe("kapiuara-stepper kapiuara-stepper--lg w");
  });
  it("rating", () => {
    expect(ratingClasses()).toBe("kapiuara-rating");
    expect(ratingClasses({ size: "sm", interactive: true, disabled: true })).toBe(
      "kapiuara-rating kapiuara-rating--sm kapiuara-rating--interactive kapiuara-rating--disabled"
    );
  });
});
