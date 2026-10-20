import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyLocaleProvider } from "../locale/CapyLocaleProvider";
import { CapyCountdown, type CapyCountdownProps } from "./CapyCountdown";

describe("CapyCountdown (DOM): passthrough en el chip", () => {
  it("id/className/style/data-* llegan al chip; role=timer y su nombre son propios", async () => {
    const to = Date.now() + 2 * 60 * 60 * 1000;
    const { container } = renderSuave(
      <CapyCountdown
        to={to}
        detail="Cierre de inscripción"
        id="cd"
        className="extra"
        style={{ marginTop: 3 }}
        data-testid="cd"
      />
    );
    const chip = screen.getByRole("timer");
    expect(chip).toBe(screen.getByTestId("cd"));
    expect(chip).toHaveAttribute("id", "cd");
    expect(chip).toHaveClass("capy-countdown", "extra");
    expect(chip).toHaveStyle({ marginTop: "3px" });
    expect(chip).toHaveAccessibleName("Cierre de inscripción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("role y aria-label no se aceptan en el tipo", () => {
    // @ts-expect-error role es propio.
    const r: CapyCountdownProps = { to: 0, role: "status" };
    // @ts-expect-error aria-label es propio (lo da `detail`).
    const l: CapyCountdownProps = { to: 0, "aria-label": "x" };
    expect([r, l]).toHaveLength(2);
  });
});

describe("CapyCountdown (DOM): locale", () => {
  it("toma unidades del provider y el plural de su locale", () => {
    const to = Date.now() + 2 * 60 * 60 * 1000 + 30_000;
    renderSuave(
      <CapyLocaleProvider
        locale="en"
        labels={{
          countdown: {
            remainingPrefix: "Remaining:",
            hour: { one: "hour", other: "hours" },
            conjunction: "and"
          }
        }}
      >
        <CapyCountdown to={to} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Remaining: 2 hours");
  });
});

describe("CapyCountdown (DOM): locale sin textos propios", () => {
  afterEach(() => vi.useRealTimers());

  it("con el locale del provider pero sin unidades localizadas, el plural es el de `es`", () => {
    // Reloj fijo: el resto no depende de cuánto tarde el render.
    vi.useFakeTimers({ now: new Date("2026-10-19T12:00:00Z"), toFake: ["Date"] });
    const to = Date.now() + 21_500;
    renderSuave(
      <CapyLocaleProvider locale="ru">
        <CapyCountdown to={to} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Faltan 21 segundos");
  });
});
