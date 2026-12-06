import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBox } from "./KapiBox";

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
