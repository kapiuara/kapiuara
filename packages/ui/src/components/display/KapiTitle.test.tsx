import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTitle } from "./KapiTitle";

describe("KapiTitle (DOM)", () => {
  it("el nivel decide el elemento: h2 por defecto", () => {
    const { rerender } = renderKapi(<KapiTitle>Sección</KapiTitle>);
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    rerender(<KapiTitle level={4}>Sección</KapiTitle>);
    expect(screen.getByRole("heading", { level: 4 })).toBeInTheDocument();
  });

  it("el tamaño visual es INDEPENDIENTE del nivel: un h2 puede verse chico y un h4 grande", () => {
    renderKapi(
      <>
        <KapiTitle level={2} size="sm">
          Chico
        </KapiTitle>
        <KapiTitle level={4} size="4xl">
          Grande
        </KapiTitle>
      </>
    );
    const chico = screen.getByRole("heading", { name: "Chico" });
    const grande = screen.getByRole("heading", { name: "Grande" });
    expect(chico.tagName).toBe("H2");
    expect(chico).toHaveClass("kapi-text--sm");
    expect(chico).not.toHaveClass("kapi-text--3xl");
    expect(grande.tagName).toBe("H4");
    expect(grande).toHaveClass("kapi-text--4xl");
  });

  it("sin size, cada nivel trae su tamaño por defecto", () => {
    renderKapi(
      <>
        <KapiTitle level={1}>Uno</KapiTitle>
        <KapiTitle level={6}>Seis</KapiTitle>
      </>
    );
    expect(screen.getByRole("heading", { name: "Uno" })).toHaveClass("kapi-text--4xl");
    expect(screen.getByRole("heading", { name: "Seis" })).toHaveClass("kapi-text--md");
  });

  it("size 5xl es el tamaño de exhibición, sobre el token --kapi-fs-5xl", () => {
    renderKapi(<KapiTitle size="5xl">Portada</KapiTitle>);
    expect(screen.getByRole("heading", { name: "Portada" })).toHaveClass("kapi-text--5xl");
    const css = readFileSync(join(import.meta.dirname, "typography.css"), "utf8");
    expect(css).toMatch(/\.kapi-text--5xl \{\s*font-size: var\(--kapi-fs-5xl\)/);
    const tokens = readFileSync(join(import.meta.dirname, "../../../../tokens/tokens.css"), "utf8");
    expect(tokens).toMatch(/--kapi-fs-5xl: 36px;/);
  });

  it("tone, weight y align cambian las clases", () => {
    renderKapi(
      <KapiTitle tone="danger" weight="medium" align="center">
        T
      </KapiTitle>
    );
    expect(screen.getByRole("heading")).toHaveClass(
      "kapi-text--tone-danger",
      "kapi-text--w-medium",
      "kapi-text--align-center"
    );
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <>
        <KapiTitle level={1}>Página</KapiTitle>
        <KapiTitle level={2} size="sm">
          Sección
        </KapiTitle>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
