import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPerson } from "./KapiPerson";

describe("KapiPerson", () => {
  it("avatar decorativo, nombre y detalle; el nombre se lee una sola vez", async () => {
    const { container } = renderKapi(
      <KapiPerson name="Ana Pérez" detail="ana.perez@example.org" className="extra" data-testid="p" />
    );
    const root = screen.getByTestId("p");
    expect(root).toHaveClass("kapi-person", "extra");
    expect(root.querySelector(".kapi-avatar")).toHaveAttribute("aria-hidden", "true");
    expect(root.querySelector(".kapi-person__name")).toHaveTextContent("Ana Pérez");
    expect(root.querySelector(".kapi-person__detail")).toHaveTextContent("ana.perez@example.org");
    expect(screen.queryByRole("img")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin detail no dibuja la línea; avatarSize llega al avatar", () => {
    renderKapi(<KapiPerson name="Ana Pérez" avatarSize="lg" data-testid="p" />);
    const root = screen.getByTestId("p");
    expect(root.querySelector(".kapi-person__detail")).toBeNull();
    expect(root.querySelector(".kapi-avatar")).toHaveClass("kapi-avatar--lg");
  });
});
