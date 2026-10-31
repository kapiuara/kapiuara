import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSparkline } from "./KapiSparkline";

const SUBE = [820, 940, 1100, 1040, 1260, 1380];

describe("KapiSparkline", () => {
  it("se nombra solo con el dato: es lo único que un lector de pantalla recibe", async () => {
    const { container } = renderKapi(<KapiSparkline values={SUBE} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Tendencia: sube, de 820 a 1380");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("deja pisar el nombre cuando el contexto ya lo dice mejor", () => {
    renderKapi(<KapiSparkline values={SUBE} aria-label="Sesiones del semestre" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Sesiones del semestre");
  });

  it("dice que baja cuando termina abajo, comparando extremos y no el pico", () => {
    renderKapi(<KapiSparkline values={[10, 99, 2]} />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/baja, de 10 a 2/);
  });

  it("toma el color del slot de la paleta, como el resto de los gráficos", () => {
    const { container } = renderKapi(<KapiSparkline values={SUBE} slot={3} />);
    const root = container.querySelector<HTMLElement>(".kapi-sparkline");
    expect(root!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-series-3)");
  });

  it("con `tone` usa un color de estado, que es para cuando la línea SIGNIFICA algo", () => {
    const { container } = renderKapi(<KapiSparkline values={SUBE} tone="danger" />);
    const root = container.querySelector<HTMLElement>(".kapi-sparkline");
    expect(root!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-danger)");
  });

  it("marca el último punto, que es donde se lee dónde quedó", () => {
    const { container } = renderKapi(<KapiSparkline values={SUBE} />);
    const last = container.querySelector<HTMLElement>(".kapi-sparkline__last");
    expect(last!.style.getPropertyValue("--kapi-chart-x")).toBe("100%");
    expect(container.querySelectorAll(".kapi-sparkline__last")).toHaveLength(1);
  });

  it("se puede apagar la marca del final", () => {
    const { container } = renderKapi(<KapiSparkline values={SUBE} last={false} />);
    expect(container.querySelector(".kapi-sparkline__last")).toBeNull();
  });

  it("el área es opcional y no está por defecto", () => {
    expect(
      renderKapi(<KapiSparkline values={SUBE} />).container.querySelector(".kapi-sparkline__area")
    ).toBeNull();
    expect(
      renderKapi(<KapiSparkline values={SUBE} area />).container.querySelector(".kapi-sparkline__area")
    ).not.toBeNull();
  });

  it("el eje llega al máximo sin redondear: el pico toca el techo", () => {
    const { container } = renderKapi(<KapiSparkline values={[10, 47]} />);
    // Con el redondeo de un eje con ticks, 47 quedaría en 78% de 60. Acá es el 100%.
    expect(
      container.querySelector<HTMLElement>(".kapi-sparkline__last")!.style.getPropertyValue("--kapi-chart-y")
    ).toBe("100%");
  });

  it("sin datos no se rompe ni queda sin nombre", async () => {
    const { container } = renderKapi(<KapiSparkline values={[]} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Tendencia");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("acepta className y style como cualquier componente del sistema", () => {
    const { container } = renderKapi(
      <KapiSparkline values={SUBE} className="mio" style={{ width: "120px" }} />
    );
    const root = container.querySelector<HTMLElement>(".kapi-sparkline");
    expect(root).toHaveClass("mio");
    expect(root!.style.width).toBe("120px");
  });
});
