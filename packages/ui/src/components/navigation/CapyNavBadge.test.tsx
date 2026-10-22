import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyNavBadge } from "./CapyNavBadge";

describe("CapyNavBadge (DOM)", () => {
  it("lo visible es aria-hidden y el label suma al nombre del contenedor", async () => {
    const { container } = renderSuave(
      <button type="button">
        Trámites
        <CapyNavBadge value={3} tone="danger" label="3 trámites vencidos" />
      </button>
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Trámites 3 trámites vencidos");
    const badge = container.querySelector(".capy-navbadge")!;
    expect(badge).toHaveAttribute("aria-hidden", "true");
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveClass("capy-badge--danger", "capy-navbadge--inline");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("corner es sólido; dot no tiene número; 0 no dibuja nada", () => {
    const { container, rerender } = renderSuave(<CapyNavBadge value={120} placement="corner" />);
    expect(container.querySelector(".capy-navbadge")).toHaveClass(
      "capy-badge--solid",
      "capy-navbadge--corner"
    );
    expect(container.querySelector(".capy-navbadge")).toHaveTextContent("99+");
    expect(container.querySelector(".capy-navbadge__sr")).toHaveTextContent("120");
    rerender(<CapyNavBadge value="dot" tone="warning" />);
    expect(container.querySelector(".capy-navbadge--dot")).toHaveTextContent("");
    expect(container.querySelector(".capy-navbadge__sr")).toBeNull();
    rerender(<CapyNavBadge value={0} />);
    expect(container.querySelector(".capy-navbadge")).toBeNull();
  });
});
