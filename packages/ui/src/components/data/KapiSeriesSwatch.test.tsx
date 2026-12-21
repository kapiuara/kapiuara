import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSeriesSwatch } from "./KapiSeriesSwatch";

const colorOf = (el: Element) => (el as HTMLElement).style.getPropertyValue("--kapi-chart-slot");

describe("KapiSeriesSwatch", () => {
  it("la serie N (desde 1) toma --kapi-series-N", () => {
    const { container } = renderKapi(<KapiSeriesSwatch series={3} label="Gastos" />);
    expect(colorOf(container.querySelector(".kapi-seriesswatch__mark")!)).toBe("var(--kapi-series-3)");
  });

  it("escribe la etiqueta con tinta y deja la muestra fuera del árbol accesible", async () => {
    const { container } = renderKapi(<KapiSeriesSwatch series={1} label="Ingresos" />);
    expect(screen.getByText("Ingresos")).toBeInTheDocument();
    expect(container.querySelector(".kapi-seriesswatch__mark")).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin etiqueta dibuja sólo la muestra", () => {
    const { container } = renderKapi(<KapiSeriesSwatch series={2} />);
    expect(container.querySelector(".kapi-seriesswatch__label")).toBeNull();
    expect(container.querySelector(".kapi-seriesswatch__mark")).not.toBeNull();
  });

  it("fuera de 1..8 usa el neutro de «Otros»: la paleta no tiene slot 9 ni cicla", () => {
    const { container } = renderKapi(
      <>
        <KapiSeriesSwatch series={9} />
        <KapiSeriesSwatch series={0} />
      </>
    );
    const marks = container.querySelectorAll(".kapi-seriesswatch__mark");
    expect(colorOf(marks[0]!)).toBe("var(--kapi-muted)");
    expect(colorOf(marks[1]!)).toBe("var(--kapi-muted)");
  });

  it("reenvía className, id y atributos nativos a la raíz", () => {
    const { container } = renderKapi(<KapiSeriesSwatch series={1} className="mia" id="m" title="Serie" />);
    const root = container.querySelector(".kapi-seriesswatch")!;
    expect(root).toHaveClass("mia");
    expect(root.id).toBe("m");
    expect(root).toHaveAttribute("title", "Serie");
  });
});
