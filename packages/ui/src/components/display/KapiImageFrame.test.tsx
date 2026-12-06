import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiImageFrame } from "./KapiImageFrame";

describe("KapiImageFrame", () => {
  it("dibuja la imagen en un marco con sus medidas (default 160×48)", async () => {
    const { container, rerender } = renderKapi(
      <KapiImageFrame data-testid="m" src="/logo.svg" alt="Logo de la app" />
    );
    const marco = screen.getByTestId("m");
    expect(marco.style.getPropertyValue("--kapi-imageframe-w")).toBe("160px");
    expect(marco.style.getPropertyValue("--kapi-imageframe-h")).toBe("48px");
    expect(screen.getByRole("img", { name: "Logo de la app" })).toHaveClass("kapi-imageframe__img");
    expect(await axe(container)).toHaveNoViolations();
    rerender(
      <KapiImageFrame data-testid="m" src="/logo.svg" alt="" width="12rem" height={64} position="center" />
    );
    expect(screen.getByTestId("m")).toHaveClass("kapi-imageframe--center");
    expect(screen.getByTestId("m").style.getPropertyValue("--kapi-imageframe-w")).toBe("12rem");
  });

  it("sin src el marco queda vacío", () => {
    const { container } = renderKapi(<KapiImageFrame alt="" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".kapi-imageframe")).not.toBeNull();
  });
});
