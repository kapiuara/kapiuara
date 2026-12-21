import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { badgeClasses, KapiBadge } from "./KapiBadge";

describe("KapiBadge que parte su texto", () => {
  it("con `wrap` suma la clase que deja partir el texto en líneas", () => {
    renderKapi(<KapiBadge wrap>Pendiente de conciliación bancaria</KapiBadge>);
    expect(screen.getByText("Pendiente de conciliación bancaria")).toHaveClass("kapi-badge--wrap");
    expect(badgeClasses({ wrap: true })).toContain("kapi-badge--wrap");
  });

  it("sin `wrap` queda en una línea, como siempre", () => {
    expect(badgeClasses()).not.toContain("kapi-badge--wrap");
  });
});
