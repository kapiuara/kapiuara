import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiBrandLoader } from "./KapiBrandLoader";

const logo = <svg width="72" height="72" data-testid="logo" />;

describe("KapiBrandLoader (DOM)", () => {
  it("es un role=status con «Cargando…» oculto y el logo decorativo", async () => {
    const { container } = renderKapi(<KapiBrandLoader logo={logo} />);
    const status = screen.getByRole("status", { name: "" });
    expect(status).toHaveClass("kapi-brandloader", "kapi-brandloader--brand");
    expect(status).toHaveTextContent("Cargando…");
    expect(status.querySelector(".kapi-sr-only")).toHaveTextContent("Cargando…");
    const wrap = screen.getByTestId("logo").parentElement!;
    expect(wrap).toHaveClass("kapi-brandloader__logo");
    expect(wrap).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it('`surface="plain"` no dibuja la banda', () => {
    renderKapi(<KapiBrandLoader logo={logo} surface="plain" />);
    const status = screen.getByRole("status");
    expect(status).toHaveClass("kapi-brandloader--plain");
    expect(status).not.toHaveClass("kapi-brandloader--brand");
  });

  it("`fullScreen` cubre la ventana e ignora `minHeight`", () => {
    renderKapi(<KapiBrandLoader logo={logo} fullScreen minHeight={300} />);
    const status = screen.getByRole("status");
    expect(status).toHaveClass("kapi-brandloader--full");
    expect(status.style.getPropertyValue("--kapi-brandloader-min")).toBe("");
  });

  it("`minHeight`: número en px, string tal cual, sin pisar el `style` del consumidor", () => {
    const { rerender } = renderKapi(<KapiBrandLoader logo={logo} minHeight={300} style={{ color: "red" }} />);
    const status = screen.getByRole("status");
    expect(status.style.getPropertyValue("--kapi-brandloader-min")).toBe("300px");
    expect(status.style.color).toBe("red");
    rerender(<KapiBrandLoader logo={logo} minHeight="40vh" />);
    expect(screen.getByRole("status").style.getPropertyValue("--kapi-brandloader-min")).toBe("40vh");
  });

  it("`minHeight` con nombre: card es la espera dentro de una tarjeta", () => {
    renderKapi(<KapiBrandLoader logo={logo} minHeight="card" />);
    expect(screen.getByRole("status").style.getPropertyValue("--kapi-brandloader-min")).toBe(
      "var(--kapi-height-card)"
    );
  });

  it("texto por locale y por prop (la prop gana)", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ brandLoader: { label: "Loading…" } }}>
        <KapiBrandLoader logo={logo} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    rerender(
      <KapiLocaleProvider labels={{ brandLoader: { label: "Loading…" } }}>
        <KapiBrandLoader logo={logo} labels={{ label: "Abriendo tu sesión…" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("status")).toHaveTextContent("Abriendo tu sesión…");
  });

  it("passthrough: ref, className, id; classNames por parte", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiBrandLoader ref={ref} logo={logo} className="mio" id="carga" classNames={{ logo: "mi-logo" }} />
    );
    const status = screen.getByRole("status");
    expect(ref.current).toBe(status);
    expect(status).toHaveClass("mio");
    expect(status).toHaveAttribute("id", "carga");
    expect(status).toHaveAttribute("data-slot", "brandLoader");
    expect(status.querySelector(".kapi-brandloader__logo")).toHaveClass("mi-logo");
  });
});
