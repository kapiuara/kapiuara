import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiCard } from "./KapiCard";

describe("KapiCard fill", () => {
  it("adds the fill class on the root, next to the card classes", () => {
    const { container } = renderKapi(
      <KapiCard fill title="Inscriptos">
        contenido
      </KapiCard>
    );
    const card = container.querySelector(".kapi-card");
    expect(card).toHaveClass("kapi-panelcard", "kapi-card--fill");
    // The body is still the part that takes the remaining height.
    expect(card?.querySelector(".kapi-card__body")).toHaveTextContent("contenido");
  });

  it("without `fill` the card keeps its classes of always", () => {
    const { container } = renderKapi(<KapiCard title="Inscriptos">contenido</KapiCard>);
    expect(container.querySelector(".kapi-card")?.className).toBe("kapi-card kapi-panelcard");
  });
});
