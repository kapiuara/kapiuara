import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraLocaleProvider } from "../locale/KapiuaraLocaleProvider";
import { KapiuaraCountdown, type KapiuaraCountdownProps } from "./KapiuaraCountdown";

describe("KapiuaraCountdown (DOM): passthrough en el chip", () => {
  it("id/className/style/data-* llegan al chip; role=timer y su nombre son propios", async () => {
    const to = Date.now() + 2 * 60 * 60 * 1000;
    const { container } = renderKapiuara(
      <KapiuaraCountdown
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
    expect(chip).toHaveClass("kapiuara-countdown", "extra");
    expect(chip).toHaveStyle({ marginTop: "3px" });
    expect(chip).toHaveAccessibleName("Cierre de inscripción");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("role y aria-label no se aceptan en el tipo", () => {
    // @ts-expect-error role es propio.
    const r: KapiuaraCountdownProps = { to: 0, role: "status" };
    // @ts-expect-error aria-label es propio (lo da `detail`).
    const l: KapiuaraCountdownProps = { to: 0, "aria-label": "x" };
    expect([r, l]).toHaveLength(2);
  });
});

describe("KapiuaraCountdown (DOM): locale", () => {
  it("toma unidades del provider y el plural de su locale", () => {
    const to = Date.now() + 2 * 60 * 60 * 1000 + 30_000;
    renderKapiuara(
      <KapiuaraLocaleProvider
        locale="en"
        labels={{
          countdown: {
            remainingPrefix: "Remaining:",
            hour: { one: "hour", other: "hours" },
            conjunction: "and"
          }
        }}
      >
        <KapiuaraCountdown to={to} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Remaining: 2 hours");
  });
});

describe("KapiuaraCountdown (DOM): locale sin textos propios", () => {
  afterEach(() => vi.useRealTimers());

  it("con el locale del provider pero sin unidades localizadas, el plural es el de `es`", () => {
    // Reloj fijo: el resto no depende de cuánto tarde el render.
    vi.useFakeTimers({ now: new Date("2026-10-19T12:00:00Z"), toFake: ["Date"] });
    const to = Date.now() + 21_500;
    renderKapiuara(
      <KapiuaraLocaleProvider locale="ru">
        <KapiuaraCountdown to={to} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveAccessibleName("Faltan 21 segundos");
  });
});
