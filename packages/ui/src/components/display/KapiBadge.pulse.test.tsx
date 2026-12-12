import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { badgeClasses, KapiBadge } from "./KapiBadge";

describe("KapiBadge pulse", () => {
  it("a pulsing badge with a dot carries the pulse modifier", () => {
    render(
      <KapiBadge dot pulse tone="success">
        En curso
      </KapiBadge>
    );
    expect(screen.getByText("En curso")).toHaveClass("kapi-badge--pulse");
  });

  it("without a dot there is nothing to pulse", () => {
    render(<KapiBadge pulse>En curso</KapiBadge>);
    expect(screen.getByText("En curso")).not.toHaveClass("kapi-badge--pulse");
  });

  it("a badge without `pulse` keeps its classes as before", () => {
    expect(badgeClasses({ tone: "success" })).toBe("kapi-badge kapi-badge--success kapi-badge--md");
  });
});
