import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSlider } from "./KapiSlider";

const wrapper = (container: HTMLElement) => container.querySelector(".kapi-slider")!;

describe("KapiSlider startLabel / endLabel", () => {
  it("renders both end texts under the track and describes the slider with them", () => {
    const { container } = renderKapi(
      <KapiSlider label="Recomendación" startLabel="Nada probable" endLabel="Muy probable" max={10} />
    );
    const ends = container.querySelector(".kapi-slider__ends")!;
    expect(ends).toHaveTextContent("Nada probable");
    expect(ends).toHaveTextContent("Muy probable");
    // Below the range, in source order.
    expect(container.querySelector(".kapi-slider__input")!.compareDocumentPosition(ends)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(screen.getByRole("slider", { name: "Recomendación" })).toHaveAccessibleDescription(
      "Nada probable Muy probable"
    );
  });

  it("renders only the end that was given", () => {
    const { container } = renderKapi(<KapiSlider aria-label="Nivel" endLabel="Máximo" />);
    expect(container.querySelector(".kapi-slider__ends")).toHaveTextContent("Máximo");
    expect(container.querySelectorAll(".kapi-slider__end")).toHaveLength(1);
  });
});

describe("KapiSlider unanswered (value null)", () => {
  it("controlled null: announces the unanswered text, shows it in the output and marks the wrapper", () => {
    const { container } = renderKapi(
      <KapiSlider label="Recomendación" showValue value={null} onChange={() => {}} name="nps" />
    );
    const slider = screen.getByRole("slider", { name: "Recomendación" });
    expect(slider).toHaveAttribute("aria-valuetext", "Sin responder");
    expect(container.querySelector("output")).toHaveTextContent("Sin responder");
    expect(wrapper(container)).toHaveClass("kapi-slider--unanswered");
    // Nothing chosen: the fill stays empty and a native form does not submit the resting position.
    expect(slider.style.getPropertyValue("--kapi-slider-pct")).toBe("0%");
    expect(slider).not.toHaveAttribute("name");
  });

  it("uncontrolled defaultValue null and the labels override", () => {
    renderKapi(<KapiSlider aria-label="Nivel" defaultValue={null} labels={{ unanswered: "Unanswered" }} />);
    expect(screen.getByRole("slider", { name: "Nivel" })).toHaveAttribute("aria-valuetext", "Unanswered");
  });

  it("the first keyboard step sets a value, even Home at the resting position", () => {
    const onChange = vi.fn();
    const { container } = renderKapi(
      <KapiSlider aria-label="Nivel" step={10} defaultValue={null} onChange={onChange} />
    );
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "Home" });
    expect(onChange).toHaveBeenCalledWith(0);
    expect(wrapper(container)).not.toHaveClass("kapi-slider--unanswered");
    expect(slider).not.toHaveAttribute("aria-valuetext");
  });

  it("an arrow key moves one step from the resting position", () => {
    const onChange = vi.fn();
    renderKapi(<KapiSlider aria-label="Nivel" step={10} value={null} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it("a pointer release on the resting position sets that value", () => {
    const onChange = vi.fn();
    const Controlled = () => {
      const [value, setValue] = useState<number | null>(null);
      return (
        <KapiSlider
          aria-label="Nivel"
          value={value}
          onChange={(v) => {
            onChange(v);
            setValue(v);
          }}
        />
      );
    };
    const { container } = renderKapi(<Controlled />);
    fireEvent.pointerUp(screen.getByRole("slider"));
    expect(onChange).toHaveBeenCalledWith(0);
    expect(wrapper(container)).not.toHaveClass("kapi-slider--unanswered");
  });

  it("a drag (native change) also answers", () => {
    const onChange = vi.fn();
    renderKapi(<KapiSlider aria-label="Nivel" defaultValue={null} onChange={onChange} />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "37" } });
    expect(onChange).toHaveBeenCalledWith(37);
  });

  it("read-only stays unanswered", () => {
    const onChange = vi.fn();
    renderKapi(<KapiSlider aria-label="Nivel" readOnly value={null} onChange={onChange} />);
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "End" });
    fireEvent.pointerUp(slider);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("the consumer's onKeyDown runs first and preventDefault skips the internal step", () => {
    const onChange = vi.fn();
    renderKapi(
      <KapiSlider aria-label="Nivel" value={null} onChange={onChange} onKeyDown={(e) => e.preventDefault()} />
    );
    fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("has no axe violations", async () => {
    const { container } = renderKapi(
      <KapiSlider label="Recomendación" showValue value={null} startLabel="Nada" endLabel="Mucho" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSlider with a number (unchanged)", () => {
  it("no unanswered mark, no end labels, no aria-valuetext and the name is submitted", async () => {
    const { container } = renderKapi(
      <KapiSlider label="Volumen" showValue value={40} onChange={() => {}} name="vol" />
    );
    const slider = screen.getByRole("slider", { name: "Volumen" });
    expect(wrapper(container)).not.toHaveClass("kapi-slider--unanswered");
    expect(container.querySelector(".kapi-slider__ends")).toBeNull();
    expect(slider).not.toHaveAttribute("aria-valuetext");
    expect(slider).not.toHaveAttribute("aria-describedby");
    expect(slider).toHaveAttribute("name", "vol");
    expect(container.querySelector("output")).toHaveTextContent("40");
    fireEvent.keyDown(slider, { key: "Home" });
    expect(slider).toHaveValue("40");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("without value or defaultValue it still starts at min, answered", () => {
    const { container } = renderKapi(<KapiSlider aria-label="Nivel" min={5} />);
    expect(screen.getByRole("slider")).toHaveValue("5");
    expect(wrapper(container)).not.toHaveClass("kapi-slider--unanswered");
  });
});

describe("KapiSlider marks", () => {
  it("draws one number per step, formatted and hidden from screen readers; the value only lands on steps", () => {
    const onChange = vi.fn();
    const { container } = renderKapi(
      <KapiSlider
        label="Espera"
        max={30}
        step={10}
        marks
        formatValue={(v) => `${v} min`}
        onChange={onChange}
      />
    );
    const marks = container.querySelector(".kapi-slider__marks")!;
    expect(marks).toHaveAttribute("aria-hidden", "true");
    expect(Array.from(marks.children, (m) => m.textContent)).toEqual(["0 min", "10 min", "20 min", "30 min"]);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "20" } });
    expect(onChange).toHaveBeenLastCalledWith(20);
  });

  it("draws none by default", () => {
    const { container } = renderKapi(<KapiSlider label="Espera" step={10} />);
    expect(container.querySelector(".kapi-slider__marks")).toBeNull();
  });
});
