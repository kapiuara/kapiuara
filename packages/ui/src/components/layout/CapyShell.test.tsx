import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useCapyTheme } from "../../hooks/useCapyTheme";
import { CapyShell } from "./CapyShell";

afterEach(() => localStorage.clear());

const ThemeLabel = () => <span data-testid="theme">{useCapyTheme().theme}</span>;

describe("CapyShell storageNamespace (DOM)", () => {
  it("lee el tema de su namespace (aislado de otras apps del mismo origen)", () => {
    localStorage.setItem("capy:theme", "light");
    localStorage.setItem("tramites:theme", "dark");
    render(
      <CapyShell storageNamespace="tramites" rightClick={false}>
        <ThemeLabel />
      </CapyShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.querySelector(".capy-suave")).toHaveAttribute("data-theme", "dark");
  });

  it("sin namespace usa capy:* (y migra v2_theme)", () => {
    localStorage.setItem("v2_theme", "dark");
    render(
      <CapyShell rightClick={false}>
        <ThemeLabel />
      </CapyShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(localStorage.getItem("capy:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
});
