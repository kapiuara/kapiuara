import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiProgress } from "./KapiProgress";

describe("KapiProgress: aria-valuetext", () => {
  it.each(["bar", "circle"] as const)(
    "%s: announces the text of the app on the indicator",
    async (variant) => {
      const { container } = renderKapi(
        <KapiProgress variant={variant} value={14.8} label="Participación" aria-valuetext="14,8 %" />
      );
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "14,8 %");
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "15");
      // Only there: on the container it would be an attribute without a role.
      expect(container.querySelectorAll("[aria-valuetext]")).toHaveLength(1);
      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it.each(["bar", "circle"] as const)("%s: without it the indicator has no text of its own", (variant) => {
    renderKapi(<KapiProgress variant={variant} value={14.8} label="Participación" />);
    const bar = screen.getByRole("progressbar", { name: "Participación" });
    expect(bar.getAttributeNames().filter((name) => name.startsWith("aria-"))).toEqual([
      "aria-valuemin",
      "aria-valuemax",
      "aria-valuenow",
      "aria-label"
    ]);
  });
});
