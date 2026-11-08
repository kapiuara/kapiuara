import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiNavBadge } from "./KapiNavBadge";

describe("KapiNavBadge (DOM)", () => {
  it("lo visible es aria-hidden y el label suma al nombre del contenedor", async () => {
    const { container } = renderKapi(
      <button type="button">
        Trámites
        <KapiNavBadge value={3} tone="danger" label="3 trámites vencidos" />
      </button>
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Trámites 3 trámites vencidos");
    const badge = container.querySelector(".kapi-navbadge")!;
    expect(badge).toHaveAttribute("aria-hidden", "true");
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveClass("kapi-badge--danger", "kapi-navbadge--inline");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`style` llega al DOM (el hueco que el gate ahora impide)", () => {
    // Aceptaba `className` y no `style`: uno de los dos únicos así en 126. El tipo ya lo acepta;
    // esto fija que de verdad llegue al elemento, que es lo que el consumidor necesita.
    const { container } = renderKapi(<KapiNavBadge value={3} style={{ marginLeft: "4px" }} />);
    expect(container.querySelector(".kapi-navbadge")).toHaveStyle({ marginLeft: "4px" });
  });

  it("corner es sólido; dot no tiene número; 0 no dibuja nada", () => {
    const { container, rerender } = renderKapi(<KapiNavBadge value={120} placement="corner" />);
    expect(container.querySelector(".kapi-navbadge")).toHaveClass(
      "kapi-badge--solid",
      "kapi-navbadge--corner"
    );
    expect(container.querySelector(".kapi-navbadge")).toHaveTextContent("99+");
    expect(container.querySelector(".kapi-navbadge__sr")).toHaveTextContent("120");
    rerender(<KapiNavBadge value="dot" tone="warning" />);
    expect(container.querySelector(".kapi-navbadge--dot")).toHaveTextContent("");
    expect(container.querySelector(".kapi-navbadge__sr")).toBeNull();
    rerender(<KapiNavBadge value={0} />);
    expect(container.querySelector(".kapi-navbadge")).toBeNull();
  });
});
