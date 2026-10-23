import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { KapiShell } from "./KapiShell";

afterEach(() => localStorage.clear());

const ThemeLabel = () => <span data-testid="theme">{useKapiTheme().theme}</span>;

describe("KapiShell storageNamespace (DOM)", () => {
  it("lee el tema de su namespace (aislado de otras apps del mismo origen)", () => {
    localStorage.setItem("kapi:theme", "light");
    localStorage.setItem("tramites:theme", "dark");
    render(
      <KapiShell storageNamespace="tramites" rightClick={false}>
        <ThemeLabel />
      </KapiShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
  });

  it("sin namespace usa kapi:* (y migra v2_theme)", () => {
    localStorage.setItem("v2_theme", "dark");
    render(
      <KapiShell rightClick={false}>
        <ThemeLabel />
      </KapiShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
});
