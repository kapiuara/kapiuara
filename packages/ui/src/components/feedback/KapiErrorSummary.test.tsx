import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import {
  DEFAULT_ERROR_SUMMARY_LABELS,
  KapiErrorSummary,
  type KapiErrorSummaryItem
} from "./KapiErrorSummary";

const ERRORS: KapiErrorSummaryItem[] = [
  { id: "email", label: "Correo", message: "Escribe un correo válido" },
  { id: "plan", message: "Elige un plan" }
];

const Form = ({ errors, onSelect }: { errors: KapiErrorSummaryItem[]; onSelect?: (id: string) => void }) => (
  <div>
    <KapiErrorSummary errors={errors} {...(onSelect ? { onSelect } : {})} />
    <label htmlFor="email">Correo</label>
    <input id="email" />
    <fieldset id="plan">
      <legend>Plan</legend>
      <input type="radio" name="plan" id="plan-a" disabled aria-label="Gratis" />
      <input type="radio" name="plan" id="plan-b" aria-label="Pro" />
    </fieldset>
  </div>
);

describe("KapiErrorSummary (DOM)", () => {
  it("renders nothing without errors", () => {
    const { container } = renderKapi(<KapiErrorSummary errors={[]} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(container.querySelector("[data-slot='error-summary']")).toBeNull();
  });

  it("renders an alert region with the default title, the count and one link per error", async () => {
    const { container } = renderKapi(<Form errors={ERRORS} />);
    const region = screen.getByRole("alert");
    expect(region).toHaveAccessibleName(DEFAULT_ERROR_SUMMARY_LABELS.title);
    expect(region).toHaveTextContent(DEFAULT_ERROR_SUMMARY_LABELS.count(2));
    expect(DEFAULT_ERROR_SUMMARY_LABELS.count(2)).toBe("Hay 2 errores.");
    expect(DEFAULT_ERROR_SUMMARY_LABELS.count(1)).toBe("Hay 1 error.");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "#email");
    expect(links[0]).toHaveTextContent("Correo");
    expect(links[0]).toHaveTextContent("Escribe un correo válido");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a label that already ends in a sign is marked, so no colon follows it", () => {
    renderKapi(
      <KapiErrorSummary
        errors={[
          { id: "a", label: "¿Desde dónde respondes?", message: "Falta" },
          { id: "b", label: "Nombre", message: "Falta" }
        ]}
      />
    );
    expect(screen.getByText("¿Desde dónde respondes?")).toHaveClass("kapi-error-summary__label--closed");
    expect(screen.getByText("Nombre")).not.toHaveClass("kapi-error-summary__label--closed");
  });

  it("a custom title replaces the default one and keeps the count", () => {
    renderKapi(<KapiErrorSummary errors={ERRORS.slice(0, 1)} title="No pudimos guardar" />);
    const region = screen.getByRole("alert");
    expect(region).toHaveAccessibleName("No pudimos guardar");
    expect(region).toHaveTextContent("Hay 1 error.");
  });

  it("takes focus when it appears", () => {
    renderKapi(<Form errors={ERRORS} />);
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("takes focus again when the list goes from empty to non-empty", () => {
    const { rerender } = renderKapi(<Form errors={[]} />);
    expect(document.body).toHaveFocus();
    rerender(<Form errors={ERRORS} />);
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("takes focus again on a new submit that still has errors", () => {
    const { rerender } = renderKapi(<Form errors={ERRORS} />);
    screen.getByRole("alert").blur();
    rerender(<Form errors={[...ERRORS]} />);
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("keeps the focus where it is on a re-render with the same list", () => {
    const { rerender } = renderKapi(<Form errors={ERRORS} />);
    screen.getByRole("alert").blur();
    rerender(<Form errors={ERRORS} />);
    expect(screen.getByRole("alert")).not.toHaveFocus();
  });

  it("does not take focus with focusOnMount={false}", () => {
    renderKapi(<KapiErrorSummary errors={ERRORS} focusOnMount={false} />);
    expect(screen.getByRole("alert")).not.toHaveFocus();
  });

  it("clicking an item focuses the input with that id and calls onSelect", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<Form errors={ERRORS} onSelect={onSelect} />);
    await user.click(screen.getByRole("link", { name: /Correo/ }));
    expect(screen.getByLabelText("Correo")).toHaveFocus();
    expect(onSelect).toHaveBeenCalledWith("email");
  });

  it("a fieldset id focuses its first enabled control", async () => {
    const { user } = renderKapi(<Form errors={ERRORS} />);
    await user.click(screen.getByRole("link", { name: /Elige un plan/ }));
    expect(screen.getByLabelText("Pro")).toHaveFocus();
  });

  it("a non-focusable target becomes focusable and takes focus", async () => {
    const { user } = renderKapi(
      <div>
        <KapiErrorSummary errors={[{ id: "q1", message: "Responde la pregunta 1" }]} />
        <div id="q1">Pregunta 1</div>
      </div>
    );
    await user.click(screen.getByRole("link"));
    expect(screen.getByText("Pregunta 1")).toHaveFocus();
  });
});
