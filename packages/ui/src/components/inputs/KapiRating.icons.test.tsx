import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiRating } from "./KapiRating";

const SATISFACTION = ["Muy insatisfecho", "Insatisfecho", "Neutral", "Satisfecho", "Muy satisfecho"] as const;

const cells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>(".kapi-rating__star"));

describe("KapiRating icon=face", () => {
  it("draws one face per value, saddest first, and lights only the chosen one", () => {
    const { container } = renderKapi(
      <KapiRating icon="face" aria-label="Satisfacción" value={2} onChange={() => {}} />
    );
    const faces = cells(container);
    expect(faces).toHaveLength(5);
    const icons = faces.map((f) => f.querySelector("svg")!.getAttribute("class"));
    expect(icons[0]).toContain("lucide-frown");
    expect(icons[2]).toContain("lucide-meh");
    expect(icons[4]).toContain("lucide-laugh");
    expect(faces.map((f) => f.dataset.fill)).toEqual(["empty", "full", "empty", "empty", "empty"]);
    // No stars and no clipped overlay: a face is whole or not chosen.
    expect(container.querySelector(".lucide-star")).toBeNull();
    expect(container.querySelector(".kapi-rating__fill")).toBeNull();
  });

  it("does not color faces by value: every face shares the same classes and no inline color", () => {
    const { container } = renderKapi(
      <KapiRating icon="face" aria-label="Satisfacción" value={5} onChange={() => {}} />
    );
    const faces = cells(container);
    expect(new Set(faces.map((f) => f.className)).size).toBe(1);
    for (const face of faces) {
      expect(face.getAttribute("style")).toBeNull();
      expect(face.querySelector("svg")!.getAttribute("style")).toBeNull();
    }
  });

  it("ignores allowHalf: the value snaps to a whole face", () => {
    renderKapi(
      <KapiRating icon="face" allowHalf aria-label="Satisfacción" value={2.5} onChange={() => {}} />
    );
    expect(screen.getByRole("slider", { name: "Satisfacción" })).toHaveAttribute("aria-valuenow", "3");
  });

  it("keyboard and click choose a face", () => {
    const onChange = vi.fn();
    const { container } = renderKapi(
      <KapiRating icon="face" aria-label="Satisfacción" defaultValue={0} onChange={onChange} />
    );
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(1);
    fireEvent.click(cells(container)[3]!);
    expect(onChange).toHaveBeenLastCalledWith(4);
  });

  it("has no axe violations", async () => {
    const { container } = renderKapi(
      <KapiRating icon="face" aria-label="Satisfacción" defaultValue={3} valueLabels={SATISFACTION} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiRating valueLabels", () => {
  it("names the value with its label and shows the selected label next to the control", () => {
    const { container } = renderKapi(
      <KapiRating aria-label="Satisfacción" value={4} onChange={() => {}} valueLabels={SATISFACTION} />
    );
    const slider = screen.getByRole("slider", { name: "Satisfacción" });
    expect(slider).toHaveAttribute("aria-valuetext", "Satisfecho");
    expect(container.querySelector(".kapi-rating__hint")).toHaveTextContent("Satisfecho");
  });

  it("shows the hovered label while the pointer is over an option, then the selected one again", () => {
    const { container } = renderKapi(
      <KapiRating
        icon="face"
        aria-label="Satisfacción"
        value={4}
        onChange={() => {}}
        valueLabels={SATISFACTION}
      />
    );
    const hint = container.querySelector(".kapi-rating__hint")!;
    fireEvent.mouseMove(cells(container)[0]!);
    expect(hint).toHaveTextContent("Muy insatisfecho");
    fireEvent.mouseLeave(screen.getByRole("slider"));
    expect(hint).toHaveTextContent("Satisfecho");
  });

  it("each keyboard step announces the label of its value", () => {
    renderKapi(<KapiRating aria-label="Satisfacción" defaultValue={1} valueLabels={SATISFACTION} />);
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuetext", "Muy insatisfecho");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuetext", "Insatisfecho");
  });

  it("without a value it falls back to the N of M text and leaves the hint empty", () => {
    const { container } = renderKapi(
      <KapiRating aria-label="Satisfacción" value={0} onChange={() => {}} valueLabels={SATISFACTION} />
    );
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "0 de 5");
    expect(container.querySelector(".kapi-rating__hint")).toBeEmptyDOMElement();
  });

  it("the read-only image is named with the label", () => {
    renderKapi(<KapiRating aria-label="Satisfacción" value={5} valueLabels={SATISFACTION} />);
    expect(screen.getByRole("img", { name: "Satisfacción: Muy satisfecho" })).toBeInTheDocument();
  });
});

describe("KapiRating default rendering (unchanged)", () => {
  it("stars with N of M and no hint", async () => {
    const { container } = renderKapi(<KapiRating aria-label="Calificación" value={3} onChange={() => {}} />);
    const slider = screen.getByRole("slider", { name: "Calificación" });
    expect(slider).toHaveAttribute("aria-valuetext", "3 de 5");
    expect(container.querySelectorAll(".kapi-rating__base.lucide-star")).toHaveLength(5);
    expect(container.querySelectorAll(".kapi-rating__fill")).toHaveLength(3);
    expect(container.querySelector(".kapi-rating__hint")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("the read-only image keeps its N of M name", () => {
    renderKapi(<KapiRating value={2} />);
    expect(screen.getByRole("img", { name: "Calificación: 2 de 5" })).toBeInTheDocument();
  });
});
