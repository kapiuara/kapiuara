import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraSteps } from "./KapiuaraSteps";

const circuit = [
  { id: "inicio", label: "Iniciado", description: "Mesa de entradas" },
  { id: "revision", label: "En revisión" },
  { id: "firma", label: "A la firma" },
  { id: "cierre", label: "Cerrado" }
];

describe("KapiuaraSteps (DOM)", () => {
  it("es una lista ordenada con un ítem por paso y aria-current en el actual", () => {
    renderKapiuara(<KapiuaraSteps steps={circuit} current="revision" aria-label="Circuito del trámite" />);
    const list = screen.getByRole("list", { name: "Circuito del trámite" });
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items.filter((li) => li.hasAttribute("aria-current"))).toHaveLength(1);
    expect(screen.getByText("Mesa de entradas")).toBeInTheDocument();
  });

  it("anuncia el estado de cada paso con texto oculto (labels por defecto)", () => {
    renderKapiuara(<KapiuaraSteps steps={circuit} current="revision" />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Completado");
    expect(items[1]).toHaveTextContent("En curso");
    expect(items[2]).toHaveTextContent("Pendiente");
    expect(items[0]).toHaveClass("is-complete");
    expect(items[2]).toHaveClass("is-upcoming");
  });

  it("status explícito gana (error) y labels parciales pisan los defaults", () => {
    renderKapiuara(
      <KapiuaraSteps
        steps={[
          { id: "a", label: "Iniciado" },
          { id: "b", label: "Revisión", status: "error" }
        ]}
        current="b"
        labels={{ error: "Rechazado" }}
      />
    );
    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveClass("is-error");
    expect(items[1]).toHaveTextContent("Rechazado");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("Completado");
  });

  it("orientación horizontal y tamaño sm por clase; passthrough nativo en el <ol>", () => {
    renderKapiuara(
      <KapiuaraSteps
        steps={circuit}
        orientation="horizontal"
        size="sm"
        className="extra"
        id="pasos"
        data-x="1"
      />
    );
    const list = screen.getByRole("list");
    expect(list).toHaveClass("kapiuara-steps", "kapiuara-steps--horizontal", "kapiuara-steps--sm", "extra");
    expect(list).toHaveAttribute("id", "pasos");
    expect(list).toHaveAttribute("data-x", "1");
  });

  it("no tiene violaciones de axe (vertical y horizontal)", async () => {
    const { container, rerender } = renderKapiuara(
      <KapiuaraSteps steps={circuit} current="firma" aria-label="Circuito" />
    );
    expect(await axe(container)).toHaveNoViolations();
    rerender(
      <KapiuaraSteps steps={circuit} current="firma" orientation="horizontal" aria-label="Circuito" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
