import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraNavBadge } from "./KapiuaraNavBadge";

describe("KapiuaraNavBadge (DOM)", () => {
  it("lo visible es aria-hidden y el label suma al nombre del contenedor", async () => {
    const { container } = renderKapiuara(
      <button type="button">
        Trámites
        <KapiuaraNavBadge value={3} tone="danger" label="3 trámites vencidos" />
      </button>
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Trámites 3 trámites vencidos");
    const badge = container.querySelector(".kapiuara-navbadge")!;
    expect(badge).toHaveAttribute("aria-hidden", "true");
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveClass("kapiuara-badge--danger", "kapiuara-navbadge--inline");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("corner es sólido; dot no tiene número; 0 no dibuja nada", () => {
    const { container, rerender } = renderKapiuara(<KapiuaraNavBadge value={120} placement="corner" />);
    expect(container.querySelector(".kapiuara-navbadge")).toHaveClass(
      "kapiuara-badge--solid",
      "kapiuara-navbadge--corner"
    );
    expect(container.querySelector(".kapiuara-navbadge")).toHaveTextContent("99+");
    expect(container.querySelector(".kapiuara-navbadge__sr")).toHaveTextContent("120");
    rerender(<KapiuaraNavBadge value="dot" tone="warning" />);
    expect(container.querySelector(".kapiuara-navbadge--dot")).toHaveTextContent("");
    expect(container.querySelector(".kapiuara-navbadge__sr")).toBeNull();
    rerender(<KapiuaraNavBadge value={0} />);
    expect(container.querySelector(".kapiuara-navbadge")).toBeNull();
  });
});
