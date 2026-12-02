import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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

describe("KapiPageHeader variant=hero · banda que desborda su columna", () => {
  it("`bleed` marca la banda; sin `hero` no hace nada", () => {
    const { rerender } = renderKapi(<KapiPageHeader variant="hero" bleed title="Inicio" />);
    expect(screen.getByRole("banner")).toHaveClass("kapi-pageheader--bleed");
    rerender(<KapiPageHeader bleed title="Personas" />);
    expect(screen.getByRole("banner")).not.toHaveClass("kapi-pageheader--bleed");
  });

  it("sin colapso no dibuja el centinela: en una columna flex con `gap` sumaba un hueco arriba", () => {
    const { container, rerender } = renderKapi(<KapiPageHeader variant="hero" title="Inicio" />);
    expect(container.querySelector(".kapi-pageheader__sentinel")).toBeNull();
    rerender(<KapiPageHeader variant="hero" collapseOnScroll title="Inicio" />);
    expect(container.querySelector(".kapi-pageheader__sentinel")).not.toBeNull();
  });

  it("la cabecera de siempre conserva su centinela (colapsa por defecto)", () => {
    const { container } = renderKapi(<KapiPageHeader title="Personas" />);
    expect(container.querySelector(".kapi-pageheader__sentinel")).not.toBeNull();
  });
});

describe("KapiPageHeader.css · variables de la banda", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiPageHeader.css"), "utf8");
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");

  it("las esquinas de abajo salen de `--kapi-pageheader-hero-radius`", () => {
    expect(flat).toMatch(/border-end-start-radius: var\(--kapi-pageheader-hero-radius, 0px\)/);
    expect(flat).toMatch(/border-end-end-radius: var\(--kapi-pageheader-hero-radius, 0px\)/);
  });

  it("el alto de la banda sale de variables con default en un token", () => {
    expect(flat).toMatch(/var\(--kapi-pageheader-hero-pt, var\(--kapi-space-18\)\)/);
    expect(flat).toMatch(/var\(--kapi-pageheader-hero-pb, var\(--kapi-space-14\)\)/);
  });

  it("`bleed` usa el ancho que publica el marco y alinea el contenido a la columna", () => {
    const bleed = flat.slice(flat.indexOf(".kapi-pageheader--bleed {"));
    expect(bleed).toMatch(
      /^[^}]*margin-inline: calc\(\(100% - var\(--kapi-pageheader-bleed-w, var\(--kapi-frame-content-w, 100%\)\)\) \/ 2\)/
    );
    expect(bleed).toMatch(/^[^}]*padding-inline:[^;]*min\(100%, var\(--kapi-pageheader-max, 100%\)\)/);
  });
});
