import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiScale } from "./KapiScale";

const LIKERT = [
  { value: 1, label: "Muy en desacuerdo" },
  { value: 2, label: "En desacuerdo" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "De acuerdo" },
  { value: 5, label: "Muy de acuerdo" }
];

describe("KapiScale (DOM)", () => {
  it("0–10 renders 11 points as a radiogroup named by its label, with no answer yet", async () => {
    const { container } = renderKapi(<KapiScale label="¿Nos recomendarías?" min={0} max={10} />);
    const group = screen.getByRole("radiogroup", { name: "¿Nos recomendarías?" });
    const radios = screen.getAllByRole("radio");
    expect(group).toBeInTheDocument();
    expect(radios).toHaveLength(11);
    expect(radios.map((r) => r.getAttribute("value"))).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10"
    ]);
    expect(screen.getByRole("radio", { name: "10" })).toBeInTheDocument();
    expect(radios.every((r) => !(r as HTMLInputElement).checked)).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a click selects the point and reports its typed value", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiScale aria-label="NPS" min={0} max={10} onChange={onChange} />);
    await user.click(screen.getByRole("radio", { name: "7" }));
    expect(onChange).toHaveBeenCalledWith(7);
    expect(screen.getByRole("radio", { name: "7" })).toBeChecked();
  });

  it("arrows move and select, like native radios", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiScale aria-label="NPS" min={0} max={10} defaultValue={5} onChange={onChange} />
    );
    await user.tab();
    expect(screen.getByRole("radio", { name: "5" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "6" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "6" })).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(6);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "4" })).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(4);
  });

  it("end labels are shown and describe the first and last points (semantic differential)", async () => {
    const { container } = renderKapi(
      <KapiScale label="El trámite fue…" min={1} max={7} startLabel="Lento" endLabel="Rápido" />
    );
    expect(screen.getByText("Lento")).toBeInTheDocument();
    expect(screen.getByText("Rápido")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "1" })).toHaveAccessibleDescription("Lento");
    expect(screen.getByRole("radio", { name: "7" })).toHaveAccessibleDescription("Rápido");
    expect(screen.getByRole("radio", { name: "4" })).not.toHaveAccessibleDescription();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a label per point names each radio and switches to the per-point layout (Likert)", async () => {
    const { container } = renderKapi(<KapiScale label="La atención fue clara" points={LIKERT} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByRole("radio", { name: "Muy de acuerdo" })).toHaveAttribute("value", "5");
    expect(screen.getByRole("radiogroup")).toHaveClass("kapi-scale--points");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("controlled: the value prop decides, and null means unanswered", async () => {
    const onChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiScale aria-label="NPS" min={0} max={10} value={3} onChange={onChange} />
    );
    expect(screen.getByRole("radio", { name: "3" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "8" }));
    expect(onChange).toHaveBeenCalledWith(8);
    // The parent did not accept the change: the control stays on 3.
    expect(screen.getByRole("radio", { name: "3" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "8" })).not.toBeChecked();
    rerender(<KapiScale aria-label="NPS" min={0} max={10} value={null} onChange={onChange} />);
    expect(screen.getAllByRole("radio").some((r) => (r as HTMLInputElement).checked)).toBe(false);
  });

  it("an owner that stores the value keeps it in sync with string values", async () => {
    const Owner = () => {
      const [value, setValue] = useState<"never" | "sometimes" | "always" | null>(null);
      return (
        <>
          <KapiScale
            aria-label="Frecuencia"
            points={[{ value: "never" }, { value: "sometimes" }, { value: "always" }]}
            value={value}
            onChange={setValue}
          />
          <output>{value ?? "sin respuesta"}</output>
        </>
      );
    };
    const { user } = renderKapi(<Owner />);
    expect(screen.getByRole("status")).toHaveTextContent("sin respuesta");
    await user.click(screen.getByRole("radio", { name: "sometimes" }));
    expect(screen.getByRole("status")).toHaveTextContent("sometimes");
    expect(screen.getByRole("radio", { name: "sometimes" })).toBeChecked();
  });

  it("required, invalid and error are exposed to assistive technology", async () => {
    const { container } = renderKapi(
      <KapiScale label="NPS" min={0} max={10} required error="Elige una opción" />
    );
    const group = screen.getByRole("radiogroup", { name: /NPS/ });
    expect(group).toHaveAttribute("aria-required", "true");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription(/Elige una opción/);
    expect(screen.getAllByRole("radio").every((r) => (r as HTMLInputElement).required)).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("invalid without a message also marks the group", () => {
    renderKapi(<KapiScale aria-label="NPS" min={0} max={10} invalid />);
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
  });

  it("no color per value: every point carries the same classes, only the selected one differs by state", () => {
    const { container } = renderKapi(<KapiScale aria-label="NPS" min={0} max={10} defaultValue={9} />);
    const points = Array.from(container.querySelectorAll('[data-slot="scale-point"]'));
    expect(points).toHaveLength(11);
    expect(new Set(points.map((p) => p.className)).size).toBe(1);
    for (const el of Array.from(container.querySelectorAll("*"))) {
      expect(el.hasAttribute("data-tone")).toBe(false);
      expect(el.hasAttribute("data-color")).toBe(false);
      expect(el.getAttribute("style")).toBeNull();
    }
  });

  it("disabled disables every point", () => {
    renderKapi(<KapiScale aria-label="NPS" min={0} max={10} disabled />);
    expect(screen.getAllByRole("radio").every((r) => (r as HTMLInputElement).disabled)).toBe(true);
  });

  it("name submits the selected value with a native form", async () => {
    const { user } = renderKapi(
      <form aria-label="Encuesta">
        <KapiScale aria-label="NPS" name="nps" min={0} max={10} />
      </form>
    );
    await user.click(screen.getByRole("radio", { name: "9" }));
    const form = screen.getByRole("form", { name: "Encuesta" }) as HTMLFormElement;
    expect(new FormData(form).get("nps")).toBe("9");
  });

  it("onBlur fires when focus leaves the group, not when moving between points", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiScale aria-label="NPS" min={0} max={10} defaultValue={2} onBlur={onBlur} />
        <button type="button">Siguiente</button>
      </>
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("compact stays one row by default: no stack class", () => {
    renderKapi(<KapiScale aria-label="NPS" min={0} max={10} />);
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveClass("kapi-scale--compact");
    expect(group).not.toHaveClass("kapi-scale--stack");
  });

  it("stack narrow marks the compact scale so it becomes a list in a narrow container", async () => {
    const { container } = renderKapi(<KapiScale label="NPS" min={0} max={10} stack="narrow" />);
    const group = screen.getByRole("radiogroup", { name: "NPS" });
    expect(group).toHaveClass("kapi-scale--compact", "kapi-scale--stack");
    expect(screen.getAllByRole("radio")).toHaveLength(11);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("stack narrow adds nothing to a scale with a label per point, which already stacks", () => {
    renderKapi(<KapiScale aria-label="Acuerdo" points={LIKERT} stack="narrow" />);
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveClass("kapi-scale--points");
    expect(group).not.toHaveClass("kapi-scale--stack");
  });

  it("stack wrap marks the compact scale so its boxes wrap into rows in a narrow container", async () => {
    const { container } = renderKapi(
      <KapiScale
        label="NPS"
        min={0}
        max={10}
        stack="wrap"
        startLabel="Nada probable"
        endLabel="Muy probable"
      />
    );
    const group = screen.getByRole("radiogroup", { name: "NPS" });
    expect(group).toHaveClass("kapi-scale--compact", "kapi-scale--wrap");
    expect(group).not.toHaveClass("kapi-scale--stack");
    expect(screen.getAllByRole("radio")).toHaveLength(11);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("stack wrap adds nothing to a scale with a label per point", () => {
    renderKapi(<KapiScale aria-label="Acuerdo" points={LIKERT} stack="wrap" />);
    expect(screen.getByRole("radiogroup", { name: "Acuerdo" })).not.toHaveClass("kapi-scale--wrap");
  });

  it("the stacked compact form is a container with a definite width and a narrow-width list", () => {
    // jsdom does not apply CSS, so the source is checked.
    const css = readFileSync(join(import.meta.dirname, "KapiScale.css"), "utf8");
    // With size containment the content does not count for the width: it needs a definite one.
    expect(css).toMatch(
      /\.kapi-scale--compact\.kapi-scale--stack \{[^}]*container-type: inline-size;[^}]*inline-size: 100%;/
    );
    expect(css).toMatch(
      /@container kapi-scale \(max-width: 479px\) \{\s*\.kapi-scale--stack > \.kapi-scale__list \{[^}]*grid-auto-flow: row;/
    );
  });

  it("help goes below the scale and the error is an alert by default", () => {
    renderKapi(<KapiScale label="NPS" min={0} max={10} help="Del 0 al 10" error="Elige una opción" />);
    const group = screen.getByRole("radiogroup");
    expect(group.compareDocumentPosition(screen.getByText("Del 0 al 10"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Elige una opción");
  });

  it("helpPosition above puts the help between the label and the scale, still describing it", () => {
    renderKapi(<KapiScale label="NPS" min={0} max={10} help="Del 0 al 10" helpPosition="above" />);
    const group = screen.getByRole("radiogroup", { name: "NPS" });
    const help = screen.getByText("Del 0 al 10");
    expect(help.previousElementSibling?.tagName).toBe("LABEL");
    expect(help.nextElementSibling).toBe(group);
    expect(group).toHaveAccessibleDescription("Del 0 al 10");
  });

  it("errorAnnounce false drops the alert and keeps the group invalid and described", () => {
    renderKapi(<KapiScale label="NPS" min={0} max={10} error="Elige una opción" errorAnnounce={false} />);
    expect(screen.queryByRole("alert")).toBeNull();
    const group = screen.getByRole("radiogroup", { name: "NPS" });
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription("Elige una opción");
  });
});
