import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiCountdown, type KapiCountdownProps } from "./KapiCountdown";

describe("KapiCountdown (DOM): passthrough en el chip", () => {
  it("id/className/style/data-* llegan al chip; role=timer y su nombre son propios", async () => {
    const to = Date.now() + 2 * 60 * 60 * 1000;
    const { container } = renderKapi(
      <KapiCountdown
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
    expect(chip).toHaveClass("kapi-countdown", "extra");
    expect(chip).toHaveStyle({ marginTop: "3px" });
    expect(chip).toHaveAccessibleName("Cierre de inscripción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("role y aria-label no se aceptan en el tipo", () => {
    // @ts-expect-error role es propio.
    const r: KapiCountdownProps = { to: 0, role: "status" };
    // @ts-expect-error aria-label es propio (lo da `detail`).
    const l: KapiCountdownProps = { to: 0, "aria-label": "x" };
    expect([r, l]).toHaveLength(2);
  });
});

describe("KapiCountdown (DOM): locale", () => {
  it("toma unidades del provider y el plural de su locale", () => {
    const to = Date.now() + 2 * 60 * 60 * 1000 + 30_000;
    renderKapi(
      <KapiLocaleProvider
        locale="en"
        labels={{
          countdown: {
            remainingPrefix: "Remaining:",
            hour: { one: "hour", other: "hours" },
            conjunction: "and"
          }
        }}
      >
        <KapiCountdown to={to} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Remaining: 2 hours");
  });
});

describe("KapiCountdown (DOM): locale sin textos propios", () => {
  afterEach(() => vi.useRealTimers());

  it("con el locale del provider pero sin unidades localizadas, el plural es el de `es`", () => {
    // Reloj fijo: el resto no depende de cuánto tarde el render.
    vi.useFakeTimers({ now: new Date("2026-10-19T12:00:00Z"), toFake: ["Date"] });
    const to = Date.now() + 21_500;
    renderKapi(
      <KapiLocaleProvider locale="ru">
        <KapiCountdown to={to} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Faltan 21 segundos");
  });
});
