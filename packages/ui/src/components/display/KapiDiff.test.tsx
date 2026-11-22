import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDiff } from "./KapiDiff";

const ANTES = "uno\ndos\ntres";
const DESPUES = "uno\nDOS\ntres";

describe("KapiDiff", () => {
  it("muestra lo quitado y lo agregado, y es accesible", async () => {
    const { container } = renderKapi(<KapiDiff before={ANTES} after={DESPUES} />);
    expect(container.querySelectorAll(".kapi-diff__cell--remove").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".kapi-diff__cell--add").length).toBeGreaterThan(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("anuncia con palabras lo que el signo dice sólo de forma visual", () => {
    // «más» y «menos» sueltos no significan nada para un lector de pantalla.
    renderKapi(<KapiDiff before={ANTES} after={DESPUES} />);
    expect(screen.getAllByText("Agregada:").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Quitada:").length).toBeGreaterThan(0);
  });

  it("sin diferencias lo dice, en vez de dibujar un marco vacío", () => {
    renderKapi(<KapiDiff before={ANTES} after={ANTES} />);
    expect(screen.getByText("No hay diferencias.")).toBeInTheDocument();
  });

  it("cambia de vista y avisa", async () => {
    const onViewChange = vi.fn();
    const { user } = renderKapi(<KapiDiff before={ANTES} after={DESPUES} onViewChange={onViewChange} />);
    await user.click(screen.getByRole("radio", { name: "Unificado" }));
    expect(onViewChange).toHaveBeenCalledWith("unified");
  });

  it("resume las líneas iguales lejanas en vez de mostrar el documento entero", () => {
    const antes = Array.from({ length: 30 }, (_, i) => `l${i}`).join("\n");
    const despues = antes.replace("l15", "CAMBIADA");
    renderKapi(<KapiDiff before={antes} after={despues} context={2} />);
    expect(screen.getByText("13 líneas sin cambios")).toBeInTheDocument();
  });
});
