import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderKapi } from "../src/test/renderKapi";
import { App } from "./App";

// Cada vista del catálogo es un chunk aparte: al entrar se ve un aviso de carga y después la vista.
describe("Vistas del catálogo con carga diferida", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("muestra el aviso de carga y después la vista", async () => {
    window.location.hash = "#/inputs/botones";
    const { container } = renderKapi(<App />);
    expect(container.querySelector("[data-demo-loading]")).not.toBeNull();
    expect(
      await screen.findByRole("heading", { name: "Variantes" }, { timeout: 15_000 })
    ).toBeInTheDocument();
    expect(container.querySelector("[data-demo-loading]")).toBeNull();
    // El primer import dinámico en vitest transforma el módulo de la vista: más lento que en el navegador.
  }, 20_000);

  it("las pantallas de ejemplo también se bajan al entrar al grupo", async () => {
    window.location.hash = "#/pantallas/tramites";
    const { container } = renderKapi(<App />);
    expect(container.querySelector("[data-demo-loading]")).not.toBeNull();
    expect(
      await screen.findByRole("heading", { name: "Todos los trámites" }, { timeout: 15_000 })
    ).toBeInTheDocument();
    expect(container.querySelector("[data-demo-loading]")).toBeNull();
  }, 20_000);
});
