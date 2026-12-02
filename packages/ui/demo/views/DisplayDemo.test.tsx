import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderKapi } from "../../src/test/renderKapi";
import { DisplayDemo } from "./DisplayDemo";

// La pestaña es el último nivel de la ruta: entrar (o refrescar) con el hash cae en esa pestaña.
describe("DisplayDemo: la pestaña sale de la URL", () => {
  afterEach(() => {
    window.location.hash = "";
  });

  it("un deep link abre esa pestaña y no la primera", () => {
    window.location.hash = "#/display/stat-timeline/timeline";
    renderKapi(<DisplayDemo />);
    expect(screen.getByRole("tab", { name: "Timeline" })).toHaveAttribute("aria-selected", "true");
  });

  it("sin pestaña en la ruta, la primera; elegir otra la escribe en la ruta", async () => {
    window.location.hash = "#/display/stat-timeline";
    const { user } = renderKapi(<DisplayDemo />);
    expect(screen.getByRole("tab", { name: "Stat e íconos" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Texto cortado" }));
    expect(window.location.hash).toBe("#/display/stat-timeline/texto");
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Texto cortado" })).toHaveAttribute("aria-selected", "true")
    );
  });

  it("una pestaña desconocida en la ruta cae en la primera", () => {
    window.location.hash = "#/display/stat-timeline/nope";
    renderKapi(<DisplayDemo />);
    expect(screen.getByRole("tab", { name: "Stat e íconos" })).toHaveAttribute("aria-selected", "true");
  });
});
