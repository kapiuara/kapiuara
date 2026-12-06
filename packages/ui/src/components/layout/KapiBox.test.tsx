import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBox } from "./KapiBox";
import { KapiCluster } from "./KapiCluster";
import { KapiStack } from "./KapiStack";

describe("KapiBox (DOM)", () => {
  it("dibuja un <div> sin clases de más, y `as` cambia el elemento", () => {
    const { rerender } = renderKapi(<KapiBox data-testid="b">x</KapiBox>);
    expect(screen.getByTestId("b").tagName).toBe("DIV");
    expect(screen.getByTestId("b")).toHaveClass("kapi-box");
    rerender(
      <KapiBox as="section" data-testid="b">
        x
      </KapiBox>
    );
    expect(screen.getByTestId("b").tagName).toBe("SECTION");
  });

  it("pad: un número son px y un string pasa tal cual (var de token incluida)", () => {
    const { rerender } = renderKapi(
      <KapiBox pad={16} data-testid="b">
        x
      </KapiBox>
    );
    expect(screen.getByTestId("b").style.paddingTop).toBe("16px");
    expect(screen.getByTestId("b").style.paddingLeft).toBe("16px");
    rerender(
      <KapiBox pad="var(--kapi-space-8)" data-testid="b">
        x
      </KapiBox>
    );
    expect(screen.getByTestId("b").style.paddingTop).toBe("var(--kapi-space-8)");
  });

  it("padX y padY pisan a pad en su eje y no tocan el otro", () => {
    renderKapi(
      <KapiBox pad={8} padX={24} data-testid="b">
        x
      </KapiBox>
    );
    const el = screen.getByTestId("b");
    expect(el.style.paddingLeft).toBe("24px");
    expect(el.style.paddingRight).toBe("24px");
    expect(el.style.paddingTop).toBe("8px");
    expect(el.style.paddingBottom).toBe("8px");
  });

  it("sin props de relleno no escribe ningún padding", () => {
    renderKapi(<KapiBox data-testid="b">x</KapiBox>);
    expect(screen.getByTestId("b").getAttribute("style")).toBeNull();
  });

  it("el style del consumidor gana sobre el relleno", () => {
    renderKapi(
      <KapiBox pad={8} style={{ paddingTop: 40 }} data-testid="b">
        x
      </KapiBox>
    );
    expect(screen.getByTestId("b").style.paddingTop).toBe("40px");
  });

  it("passthrough y ref", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiBox ref={ref} className="mia" role="region" aria-label="r">
        x
      </KapiBox>
    );
    const el = screen.getByRole("region", { name: "r" });
    expect(el).toHaveClass("kapi-box", "mia");
    expect(ref.current).toBe(el);
  });

  it("render entrega clases y handlers", async () => {
    const delConsumidor = vi.fn();
    const interno = vi.fn();
    const { user } = renderKapi(
      <KapiBox pad={8} onClick={interno} render={<button type="button" onClick={delConsumidor} />}>
        Ir
      </KapiBox>
    );
    const el = screen.getByRole("button", { name: "Ir" });
    expect(el).toHaveClass("kapi-box");
    await user.click(el);
    expect(delConsumidor).toHaveBeenCalledTimes(1);
    expect(interno).toHaveBeenCalledTimes(1);
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiBox as="section" aria-label="Datos" pad={16}>
        contenido
      </KapiBox>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("maxWidth pone la medida (nombre de la escala o largo CSS); full u omitido no ponen nada", () => {
    const { rerender } = renderKapi(<KapiBox data-testid="b" maxWidth="sm" />);
    const box = () => screen.getByTestId("b");
    expect(box()).toHaveClass("kapi-box--measure");
    expect(box().style.getPropertyValue("--kapi-box-max")).toBe("var(--kapi-width-sm)");
    rerender(<KapiBox data-testid="b" maxWidth="32.5rem" />);
    expect(box().style.getPropertyValue("--kapi-box-max")).toBe("32.5rem");
    rerender(<KapiBox data-testid="b" maxWidth="full" />);
    expect(box()).not.toHaveClass("kapi-box--measure");
    expect(box().style.getPropertyValue("--kapi-box-max")).toBe("");
  });

  it("grow y shrink={false} reparten el ancho en una fila; por defecto ninguno", () => {
    const { rerender } = renderKapi(<KapiBox data-testid="b" />);
    expect(screen.getByTestId("b").className).toBe("kapi-box");
    rerender(<KapiBox data-testid="b" grow />);
    expect(screen.getByTestId("b")).toHaveClass("kapi-box--grow");
    rerender(<KapiBox data-testid="b" shrink={false} />);
    expect(screen.getByTestId("b")).toHaveClass("kapi-box--no-shrink");
  });
});

describe("KapiBox padTop, padBottom y minHeight", () => {
  it("cada lado pisa a padY y a pad; minHeight reserva el alto", () => {
    renderKapi(<KapiBox data-testid="b" pad={8} padY={4} padTop={20} minHeight={600} />);
    const caja = screen.getByTestId("b");
    expect(caja.style.paddingTop).toBe("20px");
    expect(caja.style.paddingBottom).toBe("4px");
    expect(caja.style.paddingLeft).toBe("8px");
    expect(caja.style.minHeight).toBe("600px");
  });

  it("sin ellos, pad y padY como siempre y sin alto mínimo", () => {
    renderKapi(<KapiBox data-testid="b" pad={8} padY={4} />);
    const caja = screen.getByTestId("b");
    expect(caja.style.paddingTop).toBe("4px");
    expect(caja.style.paddingBottom).toBe("4px");
    expect(caja.style.minHeight).toBe("");
  });
});

describe("KapiStack minHeight", () => {
  it("reserva el alto, también con fill", () => {
    renderKapi(
      <>
        <KapiStack data-testid="s" minHeight="60vh" />
        <KapiStack data-testid="t" />
      </>
    );
    expect(screen.getByTestId("s").style.minHeight).toBe("60vh");
    expect(screen.getByTestId("t").style.minHeight).toBe("");
  });
});

describe("KapiCluster minHeight", () => {
  it("le da piso a la fila y sigue centrando a sus hijos; sin la prop, sin alto mínimo", () => {
    renderKapi(
      <>
        <KapiCluster data-testid="c" minHeight={64} />
        <KapiCluster data-testid="d" />
      </>
    );
    expect(screen.getByTestId("c").style.minHeight).toBe("64px");
    expect(screen.getByTestId("c")).toHaveClass("kapi-clusterx");
    expect(screen.getByTestId("d").style.minHeight).toBe("");
  });
});

describe("KapiBox maxWidth con nombre de uso", () => {
  it("form, reading y narrow leen sus tokens", () => {
    renderKapi(
      <>
        <KapiBox data-testid="f" maxWidth="form" />
        <KapiBox data-testid="r" maxWidth="reading" />
        <KapiBox data-testid="n" maxWidth="narrow" />
      </>
    );
    expect(screen.getByTestId("f").style.getPropertyValue("--kapi-box-max")).toBe("var(--kapi-width-form)");
    expect(screen.getByTestId("r").style.getPropertyValue("--kapi-box-max")).toBe(
      "var(--kapi-width-reading)"
    );
    expect(screen.getByTestId("n").style.getPropertyValue("--kapi-box-max")).toBe("var(--kapi-width-narrow)");
  });
});

describe("minHeight con nombre de uso", () => {
  it("row, panel y viewer leen sus tokens en KapiBox, KapiStack y KapiCluster", () => {
    renderKapi(
      <>
        <KapiCluster data-testid="c" minHeight="row" />
        <KapiStack data-testid="s" minHeight="viewer" />
        <KapiBox data-testid="b" minHeight="panel" />
      </>
    );
    expect(screen.getByTestId("c").style.minHeight).toBe("var(--kapi-height-row)");
    expect(screen.getByTestId("s").style.minHeight).toBe("var(--kapi-height-viewer)");
    expect(screen.getByTestId("b").style.minHeight).toBe("var(--kapi-height-panel)");
  });
});
