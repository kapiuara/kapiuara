import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";

describe("KapiPageHeader variant=hero (DOM)", () => {
  it("dibuja la banda de marca y no es sticky ni colapsa por defecto", async () => {
    const { container } = renderKapi(
      <KapiPageHeader variant="hero" title="Inicio" subtitle="Tus aplicaciones" />
    );
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("kapi-pageheader", "kapi-pageheader--hero");
    expect(header).not.toHaveClass("kapi-pageheader--sticky");
    expect(screen.getByRole("heading", { level: 1, name: "Inicio" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`sticky` explícito sigue ganando en la banda", () => {
    renderKapi(<KapiPageHeader variant="hero" sticky title="Inicio" />);
    expect(screen.getByRole("banner")).toHaveClass("kapi-pageheader--sticky");
  });

  it("`maxWidth` alinea el contenido a una columna: número en px, string tal cual", () => {
    const { rerender } = renderKapi(<KapiPageHeader variant="hero" maxWidth={960} title="Inicio" />);
    expect(screen.getByRole("banner").style.getPropertyValue("--kapi-pageheader-max")).toBe("960px");
    rerender(<KapiPageHeader variant="hero" maxWidth="60rem" title="Inicio" />);
    expect(screen.getByRole("banner").style.getPropertyValue("--kapi-pageheader-max")).toBe("60rem");
  });

  it("`maxWidth` no pisa el `style` del consumidor", () => {
    renderKapi(<KapiPageHeader variant="hero" maxWidth={960} style={{ color: "red" }} title="Inicio" />);
    const header = screen.getByRole("banner");
    expect(header.style.color).toBe("red");
    expect(header.style.getPropertyValue("--kapi-pageheader-max")).toBe("960px");
  });

  it("`overlap` marca la banda para que el contenido siguiente se monte sobre su borde", () => {
    renderKapi(<KapiPageHeader variant="hero" overlap title="Inicio" />);
    expect(screen.getByRole("banner")).toHaveClass("kapi-pageheader--overlap");
  });

  it("la variante por defecto no cambia: sin clases de banda, sticky por defecto", () => {
    renderKapi(<KapiPageHeader maxWidth={960} overlap title="Personas" />);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("kapi-pageheader--sticky");
    expect(header).not.toHaveClass("kapi-pageheader--hero");
    expect(header).not.toHaveClass("kapi-pageheader--overlap");
    expect(header.style.getPropertyValue("--kapi-pageheader-max")).toBe("");
  });
});
