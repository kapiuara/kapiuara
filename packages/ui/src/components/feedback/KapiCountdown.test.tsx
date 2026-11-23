import { act, screen } from "@testing-library/react";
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
  it("`now` fija el reloj y apaga el tick; sacarlo lo vuelve a armar", () => {
    // La prop `now` no tenía ningún test: lo único que la respaldaba era una captura binaria, así
    // que su contrato —fijar el tiempo mostrado y apagar el intervalo— estaba sin probar al nivel
    // más barato. Y es la prop de la que depende que la baseline de esta pantalla no se mueva sola.
    vi.useFakeTimers();
    try {
      const AHORA = Date.UTC(2026, 2, 10, 12, 0, 0);
      const to = AHORA + 2 * 60 * 1000 + 15 * 1000;
      vi.setSystemTime(AHORA);

      const { rerender } = renderKapi(<KapiCountdown to={to} now={AHORA} prefix="Cierra en" />);
      const fijado = screen.getByRole("timer").textContent;
      expect(fijado).toContain("2");

      // Con el reloj fijado, que pase el tiempo no mueve nada.
      act(() => void vi.advanceTimersByTime(5000));
      expect(screen.getByRole("timer").textContent).toBe(fijado);

      // Y el intervalo está apagado DE VERDAD. Mirar sólo el texto no lo prueba: `now` gana sobre
      // el estado interno, así que el texto queda igual aunque el intervalo corra. Se mide
      // contando los timers pendientes, que es lo único que distingue las dos cosas.
      expect(vi.getTimerCount()).toBe(0);

      // Y sin `now` vuelve a leer el reloj y a tictaquear.
      rerender(<KapiCountdown to={to} prefix="Cierra en" />);
      expect(screen.getByRole("timer").textContent).not.toBe(fijado);
      const vivo = screen.getByRole("timer").textContent;
      act(() => void vi.advanceTimersByTime(2000));
      expect(screen.getByRole("timer").textContent).not.toBe(vivo);
    } finally {
      vi.useRealTimers();
    }
  });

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
