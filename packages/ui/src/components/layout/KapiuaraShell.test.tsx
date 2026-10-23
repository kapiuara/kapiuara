import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useKapiuaraTheme } from "../../hooks/useKapiuaraTheme";
import { KapiuaraShell } from "./KapiuaraShell";

afterEach(() => localStorage.clear());

const ThemeLabel = () => <span data-testid="theme">{useKapiuaraTheme().theme}</span>;

describe("KapiuaraShell storageNamespace (DOM)", () => {
  it("lee el tema de su namespace (aislado de otras apps del mismo origen)", () => {
    localStorage.setItem("kapiuara:theme", "light");
    localStorage.setItem("tramites:theme", "dark");
    render(
      <KapiuaraShell storageNamespace="tramites" rightClick={false}>
        <ThemeLabel />
      </KapiuaraShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.querySelector(".kapiuara-suave")).toHaveAttribute("data-theme", "dark");
  });

  it("sin namespace usa kapiuara:* (y migra v2_theme)", () => {
    localStorage.setItem("v2_theme", "dark");
    render(
      <KapiuaraShell rightClick={false}>
        <ThemeLabel />
      </KapiuaraShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(localStorage.getItem("kapiuara:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
});
